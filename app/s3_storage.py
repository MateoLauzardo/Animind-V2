
import boto3
from botocore.exceptions import ClientError
from app.storage import FileStorage
from app.errors import StoredFileNotFoundError, InvalidFileError



class S3FileStorage(FileStorage):
    def __init__(self, bucket, endpoint_url, access_key, secret_key):

        # we set these values via terminal command 
        self.client = boto3.client(
                "s3",
                endpoint_url= endpoint_url, # where is the S3 server?
                aws_access_key_id= access_key, # who are you? username 
                aws_secret_access_key= secret_key, # who are you? password 
            )
        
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
        