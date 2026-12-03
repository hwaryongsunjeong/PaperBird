"""Terminal interface for the synthetic local Omoki prototype."""

import argparse
from uuid import uuid4

from contracts import AuthContext
from local_runtime import local_runtime


def main():
    parser=argparse.ArgumentParser(description="Local Omoki: synthetic fixture users, no AWS")
    parser.add_argument("--question",help="One question then exit")
    parser.add_argument("--user",default="alice",help="Synthetic local user only")
    parser.add_argument("--workspace",default="studio-a")
    parser.add_argument("--mock",action="store_true",help="Fixed normal-case mock; not an attack detector or semantic planner")
    parser.add_argument("--json",action="store_true",help="Print checked response JSON")
    args=parser.parse_args()
    try:
        with local_runtime(mock=args.mock) as (app,alerts):
            if args.question is None:
                print("로컬 오목이입니다. /exit로 종료합니다. 이전 대화 근거는 재사용하지 않습니다.")
                if args.mock:
                    print("고정 정상 응답을 쓰는 모의 모드입니다. 공격 탐지 성능 시험이 아닙니다.")
            while True:
                try:
                    question=args.question if args.question is not None else input("나 > ")
                except (EOFError,KeyboardInterrupt):
                    break
                if question.strip()=="/exit":
                    break
                auth=AuthContext(request_id=str(uuid4()),user_id=args.user,workspace_id=args.workspace)
                response=app.query(auth,question)
                if args.json:
                    print(response.model_dump_json(indent=2))
                else:
                    print("오목이 > "+response.text)
                    for source in response.sources:
                        print(f"  출처: {source.title} ({source.chunk_id})")
                if args.question is not None:
                    return 1 if response.status=="unavailable" else 0
        return 0
    except OSError:
        print("로컬 백엔드 포트(18081)를 확인하세요. 다른 데모가 사용 중이면 종료해 주세요.")
        return 1
    except Exception:
        print("로컬 환경을 시작하지 못했습니다. README의 환경 검사·Docker 실행 절차를 확인해 주세요.")
        return 1


if __name__=="__main__":
    raise SystemExit(main())
