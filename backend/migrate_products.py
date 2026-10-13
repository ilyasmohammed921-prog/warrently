import base64
import json
import mimetypes
import re
import uuid
from pathlib import Path

import boto3
from dotenv import load_dotenv
import os

load_dotenv()

BUCKET = os.environ["S3_BUCKET_NAME"]
REGION = os.getenv("AWS_REGION", "us-east-1")
BACKUP = Path("warrently-products-backup.json")
OUTPUT = Path("migrated-products-preview.json")

s3 = boto3.client("s3", region_name=REGION)
products = json.loads(BACKUP.read_text(encoding="utf-8"))
migrated = []

for original in products:
    product = dict(original)
    image = product.get("image") or ""

    if image.startswith("data:image/"):
        match = re.match(
            r"^data:(image/[a-zA-Z0-9.+-]+);base64,(.*)$",
            image,
            re.DOTALL,
        )
        if not match:
            raise ValueError(f"Invalid image data for {product.get('name')}")

        content_type, encoded = match.groups()
        image_bytes = base64.b64decode(encoded, validate=True)
        extension = mimetypes.guess_extension(content_type) or ".img"
        key = f"product-images/migrated-{uuid.uuid4().hex}{extension}"

        s3.put_object(
            Bucket=BUCKET,
            Key=key,
            Body=image_bytes,
            ContentType=content_type,
        )

        product["image_key"] = key
        product["image"] = ""
        print(f"Uploaded image for: {product.get('name')} -> {key}")
    else:
        product.setdefault("image_key", "")

    migrated.append(product)

OUTPUT.write_text(
    json.dumps(migrated, indent=2, ensure_ascii=False),
    encoding="utf-8",
)

print(f"\nMigration preview saved to: {OUTPUT}")
print(f"Products prepared: {len(migrated)}")
print("Existing S3 product records were not changed.")
