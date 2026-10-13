
import uuid

from flask import Flask, jsonify, request
from werkzeug.utils import secure_filename

from services.s3_service import (
    upload_image,
    get_products,
    save_products,
    generate_image_url,
)

app = Flask(__name__)

# Maximum image upload size: 5 MB
app.config["MAX_CONTENT_LENGTH"] = 5 * 1024 * 1024

ALLOWED_EXTENSIONS = {"jpg", "jpeg", "png", "webp"}

ALLOWED_MIME_TYPES = {
    "image/jpeg",
    "image/png",
    "image/webp",
}


# 1. Health check
@app.route("/api/health", methods=["GET"])
def health():
    return jsonify({
        "status": "healthy",
        "application": "Warrently",
        "message": "Flask backend is running",
    }), 200


# 2. Get all products from S3
@app.route("/api/products", methods=["GET"])
def list_products():
    try:
        products = get_products()
        return jsonify(products), 200

    except Exception:
        app.logger.exception("Failed to load products from S3")
        return jsonify({
            "error": "Unable to load products"
        }), 500


# 3. Save products to S3
@app.route("/api/products", methods=["PUT"])
def update_products():
    data = request.get_json(silent=True)

    if not isinstance(data, list):
        return jsonify({
            "error": "Expected a JSON array of products"
        }), 400

    if len(data) > 1000:
        return jsonify({
            "error": "Too many products"
        }), 400

    try:
        save_products(data)

        return jsonify({
            "message": "Products saved successfully",
            "count": len(data),
        }), 200

    except Exception:
        app.logger.exception("Failed to save products to S3")
        return jsonify({
            "error": "Unable to save products"
        }), 500


# 4. Upload a product image to S3
@app.route("/api/products/image", methods=["POST"])
def upload_product_image():
    if "image" not in request.files:
        return jsonify({
            "error": "No image file provided"
        }), 400

    image = request.files["image"]

    if not image.filename:
        return jsonify({
            "error": "No file selected"
        }), 400

    safe_name = secure_filename(image.filename)

    extension = (
        safe_name.rsplit(".", 1)[-1].lower()
        if "." in safe_name
        else ""
    )

    if extension not in ALLOWED_EXTENSIONS:
        return jsonify({
            "error": "Unsupported image extension"
        }), 400

    if image.mimetype not in ALLOWED_MIME_TYPES:
        return jsonify({
            "error": "Unsupported image content type"
        }), 400

    object_key = f"product-images/{uuid.uuid4().hex}.{extension}"

    try:
        upload_image(
            image,
            object_key,
            image.mimetype,
        )

        return jsonify({
            "message": "Product image uploaded successfully",
            "image_key": object_key,
        }), 201

    except Exception:
        app.logger.exception("S3 image upload failed")
        return jsonify({
            "error": "Image upload failed"
        }), 500


# 5. Generate a temporary URL for a private S3 image
@app.route("/api/products/image-url", methods=["GET"])
def get_product_image_url():
    object_key = request.args.get("key", "")

    if not object_key.startswith("product-images/"):
        return jsonify({
            "error": "Invalid image key"
        }), 400

    try:
        image_url = generate_image_url(object_key)

        return jsonify({
            "image_url": image_url
        }), 200

    except Exception:
        app.logger.exception("Failed to generate image URL")
        return jsonify({
            "error": "Unable to retrieve image"
        }), 500


# 6. Handle oversized uploads
@app.errorhandler(413)
def file_too_large(_error):
    return jsonify({
        "error": "Image must be 5 MB or smaller"
    }), 413


# Keep this block at the bottom of the file
if __name__ == "__main__":
    app.run(
        host="127.0.0.1",
        port=5000,
        debug=False,
    )

