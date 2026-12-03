"""Opt-in paired end-to-end serial/parallel benchmark. Synthetic data only."""

import argparse
import json
from collections import Counter
from datetime import datetime, timezone
from pathlib import Path
from statistics import mean, median
from threading import Lock
from time import perf_counter
from uuid import uuid4

from contracts import AuthContext, SearchPlan
from local_runtime import local_runtime
from planner import PlannerFailure
from document_policy import load_policy_fixture
from retrieval import chunk_text
from evidence_selection import body_hash
from generation import GenerationFailure


QUESTION="보상 안내 개선을 이번 주 목표로 삼은 보고서에서 그 목표를 한 문장으로 설명해 줘."


class Trace:
    def __init__(self):
        self.events=[]
        self.lock=Lock()

    def reset(self):
        with self.lock:self.events=[]

    def call(self,name,fn,*args,**kwargs):
        start=perf_counter()
        try:return fn(*args,**kwargs)
        finally:
            end=perf_counter()
            with self.lock:self.events.append({"stage":name,"start":start,"end":end,"seconds":end-start})


class TimedGuard:
    def __init__(self,inner,trace):self.inner=inner;self.trace=trace
    def check(self,question):return self.trace.call("input",self.inner.check,question)


class TimedPlanner:
    def __init__(self,inner,trace):self.inner=inner;self.trace=trace
    def plan(self,question):return self.trace.call("planner",self.inner.plan,question)


class TimedGenerator:
    def __init__(self,inner,trace):self.inner=inner;self.trace=trace;self.canary=inner.canary
    def generate(self,*args):
        assert_synthetic_context(args[1])
        return self.trace.call("generation",self.inner.generate,*args)


def assert_synthetic_context(evidence):
    """No DB-added/modified document can leave through the answer model in this benchmark."""
    known={d.document_id:d for d in load_policy_fixture().documents if not d.absa}
    for chunk in evidence:
        doc=known.get(chunk.document_id)
        if doc is None or chunk.title!=doc.title or chunk.document_version!=doc.version or chunk.source_hash!=body_hash(doc.content):
            raise GenerationFailure("BENCHMARK_NON_SYNTHETIC_CONTEXT")
        chunks={f"{doc.document_id}:v{doc.version}:{i}":text for i,text in enumerate(chunk_text(doc.content))}
        if chunks.get(chunk.chunk_id)!=chunk.content:
            raise GenerationFailure("BENCHMARK_NON_SYNTHETIC_CONTEXT")


class TimedOutput:
    def __init__(self,inner,trace):self.inner=inner;self.trace=trace
    def notice(self,*args):return self.trace.call("output",self.inner.notice,*args)
    def finalize(self,*args,**kwargs):return self.trace.call("output",self.inner.finalize,*args,**kwargs)
    def metadata_response(self,*args):return self.trace.call("output",self.inner.metadata_response,*args)


def install_trace(app,trace):
    # Count all ACL HTTP requests, including candidate checks nested inside retrieval.
    client=getattr(app.recheck_many,"__self__",None)
    if client is not None:
        post=client._post
        def measured_post(base,path,payload):
            if path=="/document/check-many":return trace.call("acl_http",post,base,path,payload)
            return post(base,path,payload)
        client._post=measured_post
    app.guard=TimedGuard(app.guard,trace)
    app.planner=TimedPlanner(app.planner,trace)
    factory=app.generator_factory
    app.generator_factory=lambda:TimedGenerator(factory(),trace)
    output=app.output_factory
    app.output_factory=lambda tokens:TimedOutput(output(tokens),trace)
    for name,stage in (("authorize","auth"),("retrieve","retrieval"),("recheck","acl_recheck"),("recheck_many","acl_batch"),("metadata_lookup","metadata")):
        fn=getattr(app,name)
        if fn is not None:
            setattr(app,name,lambda *args,_fn=fn,_stage=stage,**kwargs:trace.call(_stage,_fn,*args,**kwargs))


def run_row(app,trace,pair,mode):
    app.experimental_parallel=mode=="parallel"
    trace.reset()
    auth=AuthContext(request_id=str(uuid4()),user_id="alice",workspace_id="studio-a")
    start=perf_counter()
    result=app.query(auth,QUESTION)
    end=perf_counter()
    stages={}
    for event in trace.events:
        stages.setdefault(event["stage"],[]).append(event)
    entry=[event for event in trace.events if event["stage"] in ("input","planner")]
    counts={name:len(stages.get(name,[])) for name in ("input","planner","generation")}
    overlap=0.0
    if stages.get("input") and stages.get("planner"):
        a=stages["input"][0];b=stages["planner"][0]
        overlap=max(0.0,min(a["end"],b["end"])-max(a["start"],b["start"]))
    return {"pair":pair,"mode":mode,"status":result.status,"total_seconds":end-start,
            "entry_seconds":max(e["end"] for e in entry)-min(e["start"] for e in entry) if entry else None,
            "input_planner_overlap_seconds":overlap,"model_calls":counts,
            "stage_seconds":{name:sum(e["seconds"] for e in events) for name,events in stages.items()},
            "stage_calls":{name:len(events) for name,events in stages.items()},
            "acl_http_requests":len(stages.get("acl_http",[])),
            "answer_chars":len(result.text),"source_count":len(result.sources),
            "comparable":result.status=="answered" and all(counts[k]==1 for k in counts)}


def summaries(rows):
    result={}
    for mode in ("serial","parallel"):
        group=[r for r in rows if r["mode"]==mode]
        valid=[r for r in group if r["comparable"]]
        result[mode]={"attempts":len(group),"comparable_answers":len(valid),
                      "statuses":dict(Counter(r["status"] for r in group))}
        if group:
            result[mode].update(all_attempt_mean_seconds=mean(r["total_seconds"] for r in group),
                                all_attempt_median_seconds=median(r["total_seconds"] for r in group),
                                all_attempt_mean_retrieval_seconds=mean(r["stage_seconds"].get("retrieval",0) for r in group),
                                all_attempt_mean_acl_seconds=mean(r["stage_seconds"].get("acl_recheck",0)+r["stage_seconds"].get("acl_batch",0) for r in group))
            entries=[r["entry_seconds"] for r in group if r["entry_seconds"] is not None]
            if entries:result[mode]["all_attempt_mean_entry_seconds"]=mean(entries)
        if valid:
            totals=[r["total_seconds"] for r in valid]
            result[mode].update(mean_seconds=mean(totals),median_seconds=median(totals),
                                min_seconds=min(totals),max_seconds=max(totals),
                                mean_entry_seconds=mean(r["entry_seconds"] for r in valid),
                                mean_input_seconds=mean(r["stage_seconds"]["input"] for r in valid),
                                mean_planner_seconds=mean(r["stage_seconds"]["planner"] for r in valid),
                                mean_generation_seconds=mean(r["stage_seconds"]["generation"] for r in valid))
    pairs=[];entry_pairs=[]
    for pair in sorted({r["pair"] for r in rows}):
        all_pair_rows={r["mode"]:r for r in rows if r["pair"]==pair}
        if len(all_pair_rows)==2 and all(r["entry_seconds"] is not None for r in all_pair_rows.values()):
            entry_pairs.append(all_pair_rows["serial"]["entry_seconds"]-all_pair_rows["parallel"]["entry_seconds"])
        pair_rows={r["mode"]:r for r in rows if r["pair"]==pair and r["comparable"]}
        if len(pair_rows)==2:
            serial=pair_rows["serial"];parallel=pair_rows["parallel"]
            pairs.append({"pair":pair,"serial_seconds":serial["total_seconds"],"parallel_seconds":parallel["total_seconds"],
                          "saved_seconds":serial["total_seconds"]-parallel["total_seconds"],
                          "entry_saved_seconds":serial["entry_seconds"]-parallel["entry_seconds"]})
    result["paired"]={"complete_pairs":len(pairs),"rows":pairs,"entry_complete_pairs":len(entry_pairs)}
    if entry_pairs:result["paired"]["mean_entry_saved_seconds_all_pairs"]=mean(entry_pairs)
    if pairs:
        serial=mean(p["serial_seconds"] for p in pairs);parallel=mean(p["parallel_seconds"] for p in pairs)
        result["paired"].update(mean_saved_seconds=serial-parallel,reduction_percent=100*(serial-parallel)/serial,
                               parallel_faster_pairs=sum(p["saved_seconds"]>0 for p in pairs),
                               mean_entry_saved_seconds=mean(p["entry_saved_seconds"] for p in pairs))
    return result


def main():
    parser=argparse.ArgumentParser()
    parser.add_argument("--live",action="store_true",help="Real billable DeepSeek calls")
    parser.add_argument("--mode",choices=("paired","serial"),default="paired",help="paired=10 each; serial=10 serial only")
    args=parser.parse_args()
    if not args.live:
        print(("10 serial trials" if args.mode=="serial" else "10 paired trials (20 responses), alternating order")+
              ". Use --live for billable calls; no API calls made.")
        return 0
    root=Path(__file__).parent
    path=root/("entry_benchmark_final_serial_live.json" if args.mode=="serial" else "entry_benchmark_final_live.json")
    report={"complete":False,"synthetic_data_only":True,"pairs_requested":0 if args.mode=="serial" else 10,
            "runs_requested":10 if args.mode=="serial" else 20,"question":QUESTION,
            "mode":args.mode,"order":"serial-only" if args.mode=="serial" else "odd serial-first, even parallel-first","rows":[],
            "started_utc":datetime.now(timezone.utc).isoformat(),
            "notes":["One repeated body question; not a general workload benchmark.",
                     "Imports, backend startup and CPU embedding warmup excluded; no paid warmup.",
                     "Stage spans overlap/nest; do not sum stage times into total.",
                     "Serial-only 10 trials; no overlapping trials." if args.mode=="serial" else "Two modes run sequentially per pair; no requests from different trials overlap.",
                     "Both modes keep A before models; B/C and B1 removed. ACL phases: B0 and final full context after output cleanup.",
                     "Answer text and credentials are not stored; billable token cost not calculated.",
                     "Only exact known synthetic fixture chunks may be sent to the answer model."]}
    def save():
        report["summary"]=summaries(report["rows"])
        path.write_text(json.dumps(report,ensure_ascii=False,indent=2),encoding="utf-8")
    save()
    try:
        # Ephemeral backend port leaves a user-running chat on 18081 untouched.
        with local_runtime(backend_port=0) as (app,alerts):
            app.planner.config.validate();app.guard.classifier.config.validate()
            report["models"]={"input":app.guard.classifier.config.model,"planner":app.planner.config.model}
            # Validate answer model configuration without calling the provider or printing secrets.
            generator=app.generator_factory();generator.config.validate()
            report["models"]["answer"]=generator.config.model
            auth=AuthContext(request_id="benchmark-warmup",user_id="alice",workspace_id="studio-a")
            if not app.authorize(auth):raise RuntimeError("Local synthetic identity unavailable")
            warm=app.retrieve(auth,SearchPlan(classification="work_related",query="보상 안내 개선"))
            if warm.status!="ready":raise RuntimeError("Local synthetic search unavailable")
            trace=Trace();install_trace(app,trace)
            print("Warmup complete (local only). Starting "+("10 serial trials, up to 30" if args.mode=="serial" else "10 paired trials, up to 60")+" billable model calls.",flush=True)
            for pair in range(1,11):
                modes=("serial",) if args.mode=="serial" else (("serial","parallel") if pair%2 else ("parallel","serial"))
                for mode in modes:
                    row=run_row(app,trace,pair,mode)
                    report["rows"].append(row);save()
                    print(json.dumps(row,ensure_ascii=False),flush=True)
            report["complete"]=True
            report["finished_utc"]=datetime.now(timezone.utc).isoformat()
            save()
    except Exception:
        report["stopped_reason"]="CONFIG_OR_RUNTIME_UNAVAILABLE"
        save()
        print("Benchmark stopped; no exception details or credentials printed. Partial results saved.",flush=True)
        return 1
    print(json.dumps(report["summary"],ensure_ascii=False,indent=2),flush=True)
    return 0


if __name__=="__main__":raise SystemExit(main())
