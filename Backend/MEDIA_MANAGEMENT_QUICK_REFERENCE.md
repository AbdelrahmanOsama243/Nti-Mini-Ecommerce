# Product Media Management - Quick Reference

## Overview

Admin users can manage product media (images and videos) through three simple endpoints.

---

## Endpoints

### 1. Add Media

**POST** `/api/products/:productId/media`

**Request**:
```
Headers:
  Authorization: Bearer <admin_token>
  Content-Type: multipart/form-data

Body:
  images: [file1.webp, file2.jpg, ...]  (optional)
  videos: [video1.mp4, video2.webm, ...] (optional)
```

**Response**:
```json
{
  "success": true,
  "message": "Media added successfully.",
  "images": ["/uploads/Images/uuid1.webp", "/uploads/Images/uuid2.jpg"],
  "videos": ["/uploads/videos/uuid1.mp4"]
}
```

---

### 2. Replace Media

**PATCH** `/api/products/:productId/media`

**Request**:
```
Headers:
  Authorization: Bearer <admin_token>
  Content-Type: multipart/form-data

Body:
  oldPath: /uploads/Images/old-file.webp  (text field)
  images: new-file.webp                   (file field, exactly 1)
  
  OR
  
  oldPath: /uploads/videos/old-file.mp4   (text field)
  videos: new-file.mp4                    (file field, exactly 1)
```

**Rules**:
- Must upload exactly ONE file
- File type must match old file type
- Old file is deleted from disk after successful update

**Response**:
```json
{
  "success": true,
  "message": "Media replaced successfully.",
  "images": ["/uploads/Images/uuid-new.webp"],
  "videos": []
}
```

---

### 3. Delete Media

**DELETE** `/api/products/:productId/media`

**Request**:
```
Headers:
  Authorization: Bearer <admin_token>
  Content-Type: application/json

Body:
{
  "type": "image",
  "filePath": "/uploads/Images/file.webp"
}

OR

{
  "type": "video",
  "filePath": "/uploads/videos/file.mp4"
}
```

**Response**:
```json
{
  "success": true,
  "message": "Media deleted successfully.",
  "images": [],
  "videos": []
}
```

---

## Supported Formats

### Images:
- JPEG (.jpg, .jpeg)
- PNG (.png)
- WEBP (.webp)
- Max: 20 MB per file

### Videos:
- MP4 (.mp4)
- WEBM (.webm)
- Max: 20 MB per file

---

## File Storage

**Location**:
```
uploads/
├── Images/     → Product images
└── videos/     → Product videos
```

**Access**:
```
http://localhost:5000/uploads/Images/[filename]
http://localhost:5000/uploads/videos/[filename]
```

**Filename Format**: UUID + original extension
- Example: `550e8400-e29b-41d4-a716-446655440000.webp`

---

## Important Notes

1. **Authentication**: All endpoints require JWT token with admin role
2. **File Preservation**: Existing media is never deleted unless explicitly requested
3. **Error Cleanup**: Uploaded files are automatically cleaned up on errors
4. **Path Format**: Always use the format returned by the API
5. **Soft Delete**: Product soft deletion preserves media files

---

## Common Errors

| Error | Solution |
|-------|----------|
| "Invalid product ID format" | Check productId is valid MongoDB ObjectId |
| "Product not found" | Verify product exists and is not deleted |
| "Exactly one replacement file must be provided" | Upload exactly one file in PATCH request |
| "Image/Video not found in product" | Verify oldPath exists in product media |
| "File too large" | File exceeds 20 MB limit |
| "Invalid file type" | Use only supported formats (JPEG, PNG, WEBP, MP4, WEBM) |
| "Authentication required" | Add Authorization header with valid token |
| "Forbidden" | User must have admin role |

---

## Implementation Details

### Database Schema

**Product Model**:
```javascript
{
  images: [String],      // Array of image file paths
  videos: [String],      // Array of video file paths
  ...
}
```

**Example**:
```json
{
  "_id": "507f1f77bcf86cd799439011",
  "name": "Summer T-Shirt",
  "images": [
    "/uploads/Images/550e8400-e29b-41d4-a716-446655440000.webp",
    "/uploads/Images/550e8400-e29b-41d4-a716-446655440001.jpg"
  ],
  "videos": [
    "/uploads/videos/550e8400-e29b-41d4-a716-446655440100.mp4"
  ]
}
```

### Repository Methods

1. **addProductMedia(productId, newImages, newVideos)**
   - Appends new media to existing arrays

2. **replaceProductMedia(productId, oldPath, newPath, mediaType)**
   - Replaces one path with another in the specified array

3. **removeProductMedia(productId, filePath, mediaType)**
   - Removes a specific path from the array

### Controller Functions

1. **addProductMedia**
   - Validates product exists
   - Processes uploaded files
   - Converts to relative paths
   - Saves to database
   - Cleans up on failure

2. **replaceProductMedia**
   - Validates exactly one file
   - Verifies old path exists
   - Updates database
   - Deletes old file
   - Cleans up new file on failure

3. **deleteProductMedia**
   - Validates file exists in product
   - Removes from database
   - Deletes physical file
   - Prevents path traversal

---

## Example Workflow

### Upload Images for Product

```bash
curl -X POST http://localhost:5000/api/products/507f1f77bcf86cd799439011/media \
  -H "Authorization: Bearer <token>" \
  -F "images=@image1.webp" \
  -F "images=@image2.jpg"
```

### Replace an Image

```bash
curl -X PATCH http://localhost:5000/api/products/507f1f77bcf86cd799439011/media \
  -H "Authorization: Bearer <token>" \
  -F "oldPath=/uploads/Images/old-uuid.webp" \
  -F "images=@new-image.webp"
```

### Delete an Image

```bash
curl -X DELETE http://localhost:5000/api/products/507f1f77bcf86cd799439011/media \
  -H "Authorization: Bearer <token>" \
  -H "Content-Type: application/json" \
  -d '{
    "type": "image",
    "filePath": "/uploads/Images/uuid.webp"
  }'
```

---

## Security Features

✅ JWT authentication required
✅ Admin role verification
✅ File type validation
✅ File size limits
✅ File extension checking
✅ Prevents path traversal
✅ Verifies file ownership
✅ Automatic error cleanup

---

## For Students

This implementation follows the **KISS principle** (Keep It Simple, Stupid):

- Simple, readable code
- No complex abstractions
- Clear error messages
- Standard Express patterns
- Easy to debug and maintain
- Perfect for learning

