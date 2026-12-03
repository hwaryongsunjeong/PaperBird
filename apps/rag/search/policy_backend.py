"""Backend-owned local policy snapshots. Separate from team production DB contracts."""

import json

from document_policy import DocumentPolicy, PolicyDocument, PolicyUser, load_policy_fixture


def seed_policy(db):
    fixture=load_policy_fixture()
    # Additive local demo tables; existing schemas/data are not dropped or migrated.
    for schema,table,key,records in (
        ("identity","local_policy_users","user_id",fixture.users),
        ("document","local_policy_documents","document_id",fixture.documents),
    ):
        with db(schema) as c:
            c.execute(f"CREATE TABLE IF NOT EXISTS {table} ({key} VARCHAR(80) PRIMARY KEY, record JSON NOT NULL)")
            for record in records:
                c.execute(f"REPLACE INTO {table} VALUES (%s,%s)",(getattr(record,key),record.model_dump_json()))
    return fixture


def identity_context(db,auth):
    with db("identity") as c:
        c.execute("SELECT record FROM local_policy_users WHERE user_id=%s",(auth.user_id,))
        row=c.fetchone()
        if not row:return []
        user=PolicyUser.model_validate_json(row["record"])
        if not user.active or user.workspace_id!=auth.workspace_id:return []
        c.execute("SELECT record FROM local_policy_users")
        users=[PolicyUser.model_validate_json(r["record"]) for r in c.fetchall()]
    return [u for u in users if u.workspace_id==auth.workspace_id and u.organization_id==user.organization_id]


def document_context(db,user_records,document_ids=None):
    users=[PolicyUser.model_validate(r) for r in user_records]
    with db("document") as c:
        if document_ids is None:
            c.execute("SELECT record FROM local_policy_documents")
        elif document_ids:
            marks=",".join("%s" for _ in document_ids)
            c.execute(f"SELECT record FROM local_policy_documents WHERE document_id IN ({marks})",tuple(document_ids))
        else:
            return DocumentPolicy(users,[])
        docs=[PolicyDocument.model_validate_json(row["record"]) for row in c.fetchall()]
    # Document receives Identity facts over HTTP; it never reads Identity's schema.
    return DocumentPolicy(users,docs)
