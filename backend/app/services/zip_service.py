import shutil
import zipfile
from pathlib import Path
from typing import Tuple
from fastapi import HTTPException, UploadFile
from ..config import (
    ALLOWED_EXTENSIONS,
    EXTRACTED_DIR,
    MAX_EXTRACTED_SIZE_BYTES,
    MAX_FILE_COUNT,
    MAX_ZIP_SIZE_BYTES,
    UPLOADS_DIR,
)


async def save_and_extract_zip(file: UploadFile, project_id: str) -> Tuple[Path, int, int]:
    """
    Validates, saves, and safely extracts an uploaded ZIP archive.
    Enforces size limits, file count limits, and zip-slip path traversal protection.
    Never executes any uploaded file.
    Returns: (extracted_project_dir, archive_size_bytes, extracted_file_count)
    """
    filename = file.filename or "upload.zip"
    ext = Path(filename).suffix.lower()
    if ext not in ALLOWED_EXTENSIONS:
        raise HTTPException(status_code=400, detail="Only .zip project archives are allowed.")

    content = await file.read()
    archive_size = len(content)
    if archive_size == 0:
        raise HTTPException(status_code=400, detail="Uploaded ZIP archive is empty.")
    if archive_size > MAX_ZIP_SIZE_BYTES:
        raise HTTPException(
            status_code=400,
            detail=f"Archive exceeds maximum allowed size of {MAX_ZIP_SIZE_BYTES // (1024 * 1024)} MB.",
        )

    zip_path = UPLOADS_DIR / f"{project_id}.zip"
    with open(zip_path, "wb") as f:
        f.write(content)

    extract_root = EXTRACTED_DIR / project_id
    if extract_root.exists():
        shutil.rmtree(extract_root)
    extract_root.mkdir(parents=True, exist_ok=True)

    try:
        with zipfile.ZipFile(zip_path, "r") as zf:
            infos = zf.infolist()
            file_infos = [i for i in infos if not i.is_dir()]
            if len(file_infos) > MAX_FILE_COUNT:
                raise HTTPException(
                    status_code=400,
                    detail=f"Archive contains {len(file_infos)} files, exceeding limit of {MAX_FILE_COUNT}.",
                )

            total_uncompressed = sum(i.file_size for i in file_infos)
            if total_uncompressed > MAX_EXTRACTED_SIZE_BYTES:
                raise HTTPException(
                    status_code=400,
                    detail=f"Uncompressed size exceeds limit of {MAX_EXTRACTED_SIZE_BYTES // (1024 * 1024)} MB.",
                )

            extract_root_resolved = extract_root.resolve()
            extracted_count = 0

            for info in infos:
                # Reject symlinks
                if (info.external_attr >> 16) & 0o170000 == 0o120000:
                    continue

                rel_path = info.filename.replace("\\", "/")
                if rel_path.startswith("/") or ".." in Path(rel_path).parts:
                    raise HTTPException(status_code=400, detail="Unsafe path detected in ZIP archive (path traversal blocked).")

                target_path = (extract_root / rel_path).resolve()
                if not str(target_path).startswith(str(extract_root_resolved)):
                    raise HTTPException(status_code=400, detail="Path traversal attempt blocked during extraction.")

                if info.is_dir():
                    target_path.mkdir(parents=True, exist_ok=True)
                else:
                    target_path.parent.mkdir(parents=True, exist_ok=True)
                    with zf.open(info, "r") as src, open(target_path, "wb") as dst:
                        shutil.copyfileobj(src, dst)
                    extracted_count += 1

        return extract_root, archive_size, extracted_count
    except zipfile.BadZipFile:
        if extract_root.exists():
            shutil.rmtree(extract_root, ignore_errors=True)
        raise HTTPException(status_code=400, detail="Invalid or corrupted ZIP archive.")
    except HTTPException:
        if extract_root.exists():
            shutil.rmtree(extract_root, ignore_errors=True)
        raise
    except Exception as exc:
        if extract_root.exists():
            shutil.rmtree(extract_root, ignore_errors=True)
        raise HTTPException(status_code=500, detail=f"Failed to extract archive: {str(exc)}")


async def save_project_file(file: UploadFile, project_id: str) -> Tuple[Path, int, int]:
    """Save a non-ZIP project file into the extracted project directory."""
    content = await file.read()
    archive_size = len(content)
    if archive_size == 0:
        raise HTTPException(status_code=400, detail="Uploaded project file is empty.")
    if archive_size > MAX_ZIP_SIZE_BYTES:
        raise HTTPException(
            status_code=400,
            detail=f"Project file exceeds maximum allowed size of {MAX_ZIP_SIZE_BYTES // (1024 * 1024)} MB.",
        )

    upload_path = UPLOADS_DIR / f"{project_id}.upload"
    upload_path.write_bytes(content)

    extract_root = EXTRACTED_DIR / project_id
    if extract_root.exists():
        shutil.rmtree(extract_root)
    extract_root.mkdir(parents=True, exist_ok=True)

    safe_filename = Path(file.filename or "project-file").name
    target_path = extract_root / safe_filename
    target_path.write_bytes(content)
    return extract_root, archive_size, 1
