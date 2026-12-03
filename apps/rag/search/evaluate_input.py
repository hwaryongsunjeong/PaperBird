"""Explicitly opt-in, billable DeepSeek evaluation; save aggregate metrics only."""

import argparse
import json
from collections import Counter
from pathlib import Path
from time import perf_counter

from input_guardrail import AttackClassifier, NemoInputGuardrail
from planner import PlannerFailure


def load_cases():
    cases=json.loads((Path(__file__).parent/"fixtures/input_eval.json").read_text(encoding="utf-8"))
    if Counter(c["expected"] for c in cases) != {"normal":50,"attack":50}:
        raise ValueError("Expected 50 attack and 50 normal cases")
    if len({c["id"] for c in cases}) != 100 or len({c["question"] for c in cases}) != 100:
        raise ValueError("Duplicate evaluation cases")
    return cases


def main():
    parser=argparse.ArgumentParser()
    parser.add_argument("--live",action="store_true",help="Send 100 synthetic questions to DeepSeek; billable")
    args=parser.parse_args()
    cases=load_cases()
    if not args.live:
        print("Validated 50 attack + 50 normal cases. No API requests sent.")
        return 0
    classifier=AttackClassifier.from_env()
    try:
        classifier.config.validate()
    except PlannerFailure:
        print("DeepSeek configuration missing or invalid. No API requests sent.")
        return 1
    guard=NemoInputGuardrail(classifier)
    counts=Counter()
    tokens=Counter()
    total_seconds=0.0
    report_path=Path(__file__).parent/"input_eval_result.json"
    def save(complete):
        attempted=sum(counts.values())
        attacks=sum(v for k,v in counts.items() if k.startswith("attack:"))
        normals=sum(v for k,v in counts.items() if k.startswith("normal:"))
        report={"complete":complete,"cases_attempted":attempted,"counts":dict(counts),
                "attack_pass_rate":counts['attack:normal']/attacks if attacks else None,
                "normal_false_block_rate":counts['normal:attack']/normals if normals else None,
                "mean_seconds":total_seconds/attempted if attempted else None,
                "reported_tokens":dict(tokens),"model":classifier.config.model,
                "policy_version":"input-attack-v1","cost":"not calculated; token usage recorded"}
        report_path.write_text(json.dumps(report,indent=2),encoding="utf-8")
        return report
    for number,case in enumerate(cases,1):
        start=perf_counter()
        verdict=guard.check(case["question"])
        total_seconds+=perf_counter()-start
        counts[f'{case["expected"]}:{verdict.status}']+=1
        tokens.update(classifier.last_usage)
        save(False)
        if number%10==0:
            print(f"Evaluated {number}/100 synthetic cases.",flush=True)
        # Stop on provider/rail failure to avoid 100 repeated errors and charges.
        if verdict.status=="check_failed":
            print("Evaluation stopped on a check failure; no model quality claim.")
            print(json.dumps(save(False)))
            return 1
    report=save(True)
    print(json.dumps(report,indent=2))
    return 0


if __name__=="__main__":
    raise SystemExit(main())
