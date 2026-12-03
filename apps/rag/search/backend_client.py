"""Strict HTTP adapter for the local Identity/Document stand-ins."""

from dataclasses import dataclass
from urllib.parse import urlparse

import httpx
import re
from metadata import MetadataQuery, MetadataResult
from contracts import ContentRequest
from evidence_selection import ContentResult
from acl_batch import BatchCheckRequest, validate_batch


@dataclass(frozen=True,repr=False)
class BackendConfig:
    identity_base_url: str = "http://127.0.0.1:18081"
    document_base_url: str = "http://127.0.0.1:18081"
    service_token: str = ""

    def validate(self):
        for value in (self.identity_base_url,self.document_base_url):
            parsed=urlparse(value)
            local=parsed.scheme=="http" and parsed.hostname in ("127.0.0.1","localhost","::1")
            if not local or not parsed.hostname or parsed.username or parsed.password or parsed.query or parsed.fragment:
                raise ValueError("Local loopback backend endpoint required")


class BackendClient:
    def __init__(self,config=BackendConfig(),transport=None):
        config.validate()
        self.config=config
        self.transport=transport

    def _post(self,base,path,payload):
        headers={"Authorization":"Bearer "+self.config.service_token} if self.config.service_token else {}
        with httpx.Client(transport=self.transport,timeout=5,follow_redirects=False,trust_env=False) as client:
            response=client.post(base.rstrip("/")+path,json=payload,headers=headers)
        response.raise_for_status()
        if response.status_code!=200:
            raise ValueError("Unexpected backend status")
        return response.json()

    def authorize(self,auth):
        data=self._post(self.config.identity_base_url,"/identity/verify",{"auth":auth.model_dump()})
        if not isinstance(data,dict) or type(data.get("authenticated")) is not bool:
            raise ValueError("Invalid auth response")
        return data["authenticated"]

    def recheck(self,auth,document_id):
        data=self._post(self.config.document_base_url,"/document/check",{"auth":auth.model_dump(),"document_id":document_id})
        if not isinstance(data,dict) or type(data.get("allowed")) is not bool:
            raise ValueError("Invalid ACL response")
        if data["allowed"] and (type(data.get("version")) is not int or data["version"]<1):
            raise ValueError("Invalid document version")
        result={"allowed":data["allowed"],"version":data.get("version")}
        if data.get("content_hash") is not None:
            if not isinstance(data["content_hash"],str) or not re.fullmatch(r"[0-9a-f]{64}",data["content_hash"]):
                raise ValueError("Invalid content hash")
            result["content_hash"]=data["content_hash"]
        return result

    def call(self,path,auth,**kwargs):
        if path=="/identity/verify":
            return {"authenticated":self.authorize(auth)}
        if path=="/document/check":
            return self.recheck(auth,kwargs["document_id"])
        if path=="/document/check-many":
            return {"results":self.recheck_many(auth,kwargs["document_ids"])}
        if path=="/document/content":
            request=ContentRequest.model_validate(kwargs["content"])
            data=self._post(self.config.document_base_url,path,{"auth":auth.model_dump(),
                "content":request.model_dump(),"report_type":kwargs.get("report_type")})
            return ContentResult.model_validate(data).model_dump()
        raise ValueError("Unsupported backend operation")

    def metadata(self,auth,query):
        query=MetadataQuery.model_validate(query)
        data=self._post(self.config.document_base_url,"/document/metadata",
                        {"auth":auth.model_dump(),"query":query.model_dump()})
        return MetadataResult.model_validate(data)

    def recheck_many(self,auth,document_ids):
        ids=BatchCheckRequest(document_ids=document_ids).document_ids
        if not ids:return {}
        data=self._post(self.config.document_base_url,"/document/check-many",
                        {"auth":auth.model_dump(),"document_ids":ids})
        return validate_batch(data,ids)
