FROM python:3.11-slim

WORKDIR /app

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1

RUN apt-get update && apt-get install -y --no-install-recommends \
    build-essential \
    tesseract-ocr \
    && rm -rf /var/lib/apt/lists/*

# docling needs torch. Install it first from the PyTorch index so pip keeps it instead of PyPI's
# default CUDA build (~3 GB of GPU libraries that Fargate cannot use). For a GPU host, build with
# --build-arg TORCH_VARIANT=cu128 (or another CUDA variant); docling uses the GPU when torch sees one.
ARG TORCH_VARIANT=cpu
RUN pip install --no-cache-dir torch torchvision \
    --index-url https://download.pytorch.org/whl/${TORCH_VARIANT}

COPY apps/ai/requirements.txt ./
RUN pip install --no-cache-dir -r requirements.txt

# Bake the local embedding model into the image so containers never download it at runtime.
ARG EMBEDDING_MODEL=BAAI/bge-small-en-v1.5
ENV EMBEDDING_PROVIDER=local \
    EMBEDDING_MODEL=${EMBEDDING_MODEL} \
    EMBEDDING_CACHE_DIR=/opt/fastembed
RUN python -c "import os; from fastembed import TextEmbedding; TextEmbedding(os.environ['EMBEDDING_MODEL'], cache_dir=os.environ['EMBEDDING_CACHE_DIR'])"

# Same folders as the repository: the code finds the project root by counting up from its own files.
COPY apps/ai/src/ ./apps/ai/src/

ENV PYTHONPATH=/app/apps/ai/src

EXPOSE 8000
CMD ["uvicorn", "tenderpulse_ai.main:app", "--host", "0.0.0.0", "--port", "8000"]
