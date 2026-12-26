
from urllib.parse import quote

import boto3
from botocore.config import Config
from botocore.exceptions import ClientError
from app.storage import FileStorage
from app.errors import StoredFileNotFoundError, InvalidFileError



class S3FileStorage(FileStorage):
    def __init__(self, bucket, endpoint_url, access_key, secret_key):

        # we set these values via terminal command 
        client_settings = {}
        
        # s3v4 is the way of signing links that works in every AWS region and with MinIO
        if endpoint_url is not None:
            client_settings["endpoint_url"] = endpoint_url # where is the S3 server?
            client_settings["config"] = Config(signature_version="s3v4")
        
        # no endpoint means real AWS S3, boto3 already knows where that is
        # "virtual" puts the region in the links, without it links to a brand new bucket can fail
        else:
            client_settings["config"] = Config(signature_version="s3v4", s3={"addressing_style": "virtual"})
        
        # no keys at all means boto3 finds the credentials on its own (the IAM role on AWS)
        if access_key is not None or secret_key is not None:
            client_settings["aws_access_key_id"] = access_key # who are you? username 
            client_settings["aws_secret_access_key"] = secret_key # who are you? password 
        
        self.client = boto3.client("s3", **client_settings)
        
        self.bucket = bucket # we keep variable of bucket as we need to be able to write, read and delete from it 
        self.endpoint_url = endpoint_url
    
    
        
    def save(self, key, data):
        if key is None:
            raise InvalidFileError("key cannot be None") 
        else:
            self.client.put_object(Bucket=self.bucket, Key=key, Body=data)
    
    
    def read(self, key):
        try:
            response = self.client.get_object(Bucket=self.bucket, Key=key)
        except ClientError:
            raise StoredFileNotFoundError(key)
        return response["Body"].read()
        
    
    
    def delete(self, key):
        if not self.exists(key):
            raise StoredFileNotFoundError(key)
        else:
            self.client.delete_object(Bucket=self.bucket, Key=key)
    
    
    
    def exists(self, key):
        try:
            self.client.head_object(Bucket=self.bucket, Key=key)
            return True
        except ClientError:
            return False
    
    
    
    # head_object only asks for the info about the file, so a big video is not downloaded
    def size(self, key):
        try:
            response = self.client.head_object(Bucket=self.bucket, Key=key)
        except ClientError:
            raise StoredFileNotFoundError(key)
        return response["ContentLength"]
    
    
    
    # the link is made here without asking S3, so it does not check that the file exists
    def url(self, key, expires_seconds=3600, download_name=None):
        
        params = {"Bucket": self.bucket, "Key": key}
        
        # with a name the browser downloads the file, without one the video plays in the page
        if download_name is not None:
            
            # a quote or backslash would end the name too early
            safe_name = download_name.replace("\\", "_").replace('"', "_")
            disposition = f'attachment; filename="{safe_name}"'
            
            # S3 refuses letters like Japanese ones here, so those names are sent in the encoded form
            if not safe_name.isascii():
                disposition = f"attachment; filename*=UTF-8''{quote(safe_name, safe='')}"
            
            params["ResponseContentDisposition"] = disposition
        
        return self.client.generate_presigned_url("get_object", Params=params, ExpiresIn=expires_seconds)
        