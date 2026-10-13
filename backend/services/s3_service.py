
import json
import os

import boto3
from botocore.exceptions import ClientError
from dotenv import load_dotenv

load_dotenv()

BUCKET_NAME = os.getenv("S3_BUCKET_NAME")
AWS_REGION = os.getenv("AWS_REGION", "us-east-1")
PRODUCTS_KEY = "data/products.json"

s3_client = boto3.client("s3", region_name=AWS_REGION)


def upload_image(file_obj, object_key, content_type):
    s3_client.upload_fileobj(
        file_obj,
        BUCKET_NAME,
        object_key,
        ExtraArgs={"ContentType": content_type}
    )


def get_products():
    try:
        response = s3_client.get_object(
            Bucket=BUCKET_NAME,
            Key=PRODUCTS_KEY
        )
        content = response["Body"].read().decode("utf-8")
        products = json.loads(content)

        if not isinstance(products, list):
            raise ValueError("Products JSON must contain a list")

        return products

    except ClientError as error:
        error_code = error.response.get("Error", {}).get("Code", "")

        if error_code in ("NoSuchKey", "404"):
            return []

        raise


def save_products(products):
    if not isinstance(products, list):
        raise ValueError("Products must be a list")

    content = json.dumps(
        products,
        ensure_ascii=False,
        indent=2
    )

    s3_client.put_object(
        Bucket=BUCKET_NAME,
        Key=PRODUCTS_KEY,
        Body=content.encode("utf-8"),
        ContentType="application/json"
    )

def generate_image_url(object_key):
    if not object_key or not object_key.startswith("product-images/"):
        raise ValueError("Invalid image key")

    return s3_client.generate_presigned_url(
        "get_object",
        Params={
            "Bucket": BUCKET_NAME,
            "Key": object_key,
        },
        ExpiresIn=3600,
    )

def generate_image_url(object_key):
    if (
        not object_key
        or not object_key.startswith("product-images/")
        or ".." in object_key
    ):
        raise ValueError("Invalid image key")

    return s3_client.generate_presigned_url(
        "get_object",
        Params={
            "Bucket": BUCKET_NAME,
            "Key": object_key,
        },
        ExpiresIn=3600,
    )

