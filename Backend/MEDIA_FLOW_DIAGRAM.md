# Product Media Management - Flow Diagram

## 1. POST - Add Media Flow

```
┌─────────────────────────────────────────────────────────────────┐
│ CLIENT (Admin)                                                  │
│ POST /api/products/:productId/media                            │
│ + Authorization: Bearer <token>                                │
│ + multipart/form-data: images[], videos[]                      │
└─────────┬───────────────────────────────────────────────────────┘
          │
          ▼
┌─────────────────────────────────────────────────────────────────┐
│ MIDDLEWARE CHAIN                                                │
├─────────────────────────────────────────────────────────────────┤
│ 1. authenticate                                                 │
│    └─ Verify JWT token                                         │
│                                                                 │
│ 2. authorize('admin')                                          │
│    └─ Check user.role === 'admin'                             │
│                                                                 │
│ 3. uploadProductMedia (Multer)                                │
│    └─ Save files to disk                                       │
│       ├─ Images → /uploads/Images/[UUID].ext                 │
│       └─ Videos → /uploads/videos/[UUID].ext                 │
│    └─ Populate req.files                                      │
└─────────┬───────────────────────────────────────────────────────┘
          │
          ▼
┌─────────────────────────────────────────────────────────────────┐
│ CONTROLLER: addProductMedia                                     │
├─────────────────────────────────────────────────────────────────┤
│ 1. Validate productId format                                    │
│    └─ Joi: objectId validation                                 │
│                                                                 │
│ 2. Find Product by ID                                          │
│    └─ await ProductRepo.getById(productId)                    │
│    └─ Check: !deleted                                          │
│                                                                 │
│ 3. Build file paths                                            │
│    └─ req.files.images → ['/uploads/Images/file1.ext', ...]  │
│    └─ req.files.videos → ['/uploads/videos/file1.ext', ...]  │
│                                                                 │
│ 4. Add to Product                                              │
│    └─ await ProductRepo.addProductMedia(id, images, videos)  │
│       └─ $push with $each operator                            │
│                                                                 │
│ 5. Error Cleanup                                               │
│    └─ If error: delete uploaded files from disk               │
└─────────┬───────────────────────────────────────────────────────┘
          │
          ▼
┌─────────────────────────────────────────────────────────────────┐
│ REPOSITORY: addProductMedia                                     │
├─────────────────────────────────────────────────────────────────┤
│ await Product.findByIdAndUpdate(productId,                      │
│   {                                                              │
│     $push: {                                                     │
│       images: { $each: [path1, path2, ...] },                  │
│       videos: { $each: [path1, path2, ...] }                   │
│     }                                                            │
│   },                                                             │
│   { new: true }                                                  │
│ )                                                                │
└─────────┬───────────────────────────────────────────────────────┘
          │
          ▼
┌─────────────────────────────────────────────────────────────────┐
│ MONGODB                                                         │
├─────────────────────────────────────────────────────────────────┤
│ Update Product document                                         │
│ Append images[] and videos[] arrays                            │
│ Return updated product                                          │
└─────────┬───────────────────────────────────────────────────────┘
          │
          ▼
┌─────────────────────────────────────────────────────────────────┐
│ RESPONSE (200 OK)                                               │
├─────────────────────────────────────────────────────────────────┤
│ {                                                                │
│   "success": true,                                              │
│   "message": "Media added successfully.",                       │
│   "images": ["/uploads/Images/uuid1.ext", ...],               │
│   "videos": ["/uploads/videos/uuid1.ext", ...]                │
│ }                                                                │
└─────────────────────────────────────────────────────────────────┘
```

---

## 2. PATCH - Replace Media Flow

```
┌──────────────────────────────────────────────────────────────────┐
│ CLIENT (Admin)                                                   │
│ PATCH /api/products/:productId/media                            │
│ + Authorization: Bearer <token>                                 │
│ + multipart/form-data:                                          │
│   - oldPath: /uploads/Images/old.ext (text field)              │
│   - images: newFile.ext (file field, exactly 1)               │
└──────────┬────────────────────────────────────────────────────────┘
           │
           ▼
┌──────────────────────────────────────────────────────────────────┐
│ MIDDLEWARE CHAIN                                                 │
├──────────────────────────────────────────────────────────────────┤
│ 1. authenticate                                                  │
│ 2. authorize('admin')                                           │
│ 3. uploadProductMedia                                           │
│    └─ Save file to disk: /uploads/Images/[new-UUID].ext       │
│    └─ Populate req.files.images[0]                             │
└──────────┬────────────────────────────────────────────────────────┘
           │
           ▼
┌──────────────────────────────────────────────────────────────────┐
│ CONTROLLER: replaceProductMedia                                  │
├──────────────────────────────────────────────────────────────────┤
│ 1. Validate productId                                           │
│                                                                  │
│ 2. Find Product                                                 │
│                                                                  │
│ 3. Validate Replacement Request                                │
│    └─ Joi: replaceMediaSchema                                  │
│    └─ oldPath must be provided                                 │
│                                                                  │
│ 4. Check File Count                                            │
│    └─ Exactly one file must be uploaded                        │
│    └─ If not: cleanup & return 400                             │
│                                                                  │
│ 5. Determine Media Type                                        │
│    └─ images[] or videos[]                                     │
│                                                                  │
│ 6. Verify Old Path Exists                                      │
│    └─ oldPath in product[mediaType]?                          │
│    └─ If not: cleanup & return 400                             │
│                                                                  │
│ 7. Build New Path                                              │
│    └─ /uploads/Images/[new-UUID].ext                          │
│                                                                  │
│ 8. Replace in Database                                         │
│    └─ await ProductRepo.replaceProductMedia(...)              │
└──────────┬────────────────────────────────────────────────────────┘
           │
           ▼
┌──────────────────────────────────────────────────────────────────┐
│ REPOSITORY: replaceProductMedia                                  │
├──────────────────────────────────────────────────────────────────┤
│ await Product.findByIdAndUpdate(productId,                       │
│   {                                                               │
│     $set: { "images.$": newPath }                               │
│   },                                                              │
│   {                                                               │
│     arrayFilters: [{ "images": oldPath }],                      │
│     new: true                                                    │
│   }                                                               │
│ )                                                                 │
└──────────┬────────────────────────────────────────────────────────┘
           │
           ▼
┌──────────────────────────────────────────────────────────────────┐
│ DATABASE UPDATE SUCCESS?                                         │
└──────────┬────────────────────────────────────────────────────────┘
           │
      ┌────┴────┐
      │          │
     YES        NO
      │          │
      ▼          ▼
┌──────────┐  ┌──────────┐
│ Delete   │  │ Cleanup  │
│ Old File │  │ New File │
└────┬─────┘  └────┬─────┘
     │             │
     ▼             ▼
┌──────────────────────────────────────────────────────────────────┐
│ RESPONSE                                                         │
├──────────────────────────────────────────────────────────────────┤
│ Success (200):                                                   │
│ {                                                                │
│   "success": true,                                              │
│   "message": "Media replaced successfully.",                    │
│   "images": ["/uploads/Images/new-uuid.ext"],                 │
│   "videos": []                                                  │
│ }                                                                │
│                                                                  │
│ Error (400/500):                                                │
│ {                                                                │
│   "success": false,                                             │
│   "message": "Error description"                               │
│ }                                                                │
└──────────────────────────────────────────────────────────────────┘
```

---

## 3. DELETE - Remove Media Flow

```
┌──────────────────────────────────────────────────────────────────┐
│ CLIENT (Admin)                                                   │
│ DELETE /api/products/:productId/media                           │
│ + Authorization: Bearer <token>                                 │
│ + JSON Body:                                                    │
│   {                                                             │
│     "type": "image",                                            │
│     "filePath": "/uploads/Images/file.ext"                    │
│   }                                                             │
└──────────┬────────────────────────────────────────────────────────┘
           │
           ▼
┌──────────────────────────────────────────────────────────────────┐
│ MIDDLEWARE CHAIN                                                 │
├──────────────────────────────────────────────────────────────────┤
│ 1. authenticate                                                  │
│ 2. authorize('admin')                                           │
│    (No Multer needed - no file upload)                         │
└──────────┬────────────────────────────────────────────────────────┘
           │
           ▼
┌──────────────────────────────────────────────────────────────────┐
│ CONTROLLER: deleteProductMedia                                   │
├──────────────────────────────────────────────────────────────────┤
│ 1. Validate productId                                           │
│                                                                  │
│ 2. Find Product                                                 │
│    └─ Check: !deleted                                          │
│                                                                  │
│ 3. Validate Request Body                                       │
│    └─ Joi: deleteMediaSchema                                   │
│    └─ type: "image" | "video"                                  │
│    └─ filePath: string (required)                              │
│                                                                  │
│ 4. Determine Media Array                                       │
│    └─ type === "image" → images                               │
│    └─ type === "video" → videos                               │
│                                                                  │
│ 5. Verify File Ownership                                       │
│    └─ filePath in product[mediaType]?                         │
│    └─ If not: return 400 (file not found)                     │
│                                                                  │
│ 6. Remove from Database                                        │
│    └─ await ProductRepo.removeProductMedia(...)               │
│       └─ $pull operator removes from array                     │
└──────────┬────────────────────────────────────────────────────────┘
           │
           ▼
┌──────────────────────────────────────────────────────────────────┐
│ REPOSITORY: removeProductMedia                                   │
├──────────────────────────────────────────────────────────────────┤
│ await Product.findByIdAndUpdate(productId,                       │
│   {                                                               │
│     $pull: { images: filePath }                                 │
│   },                                                              │
│   { new: true }                                                  │
│ )                                                                 │
└──────────┬────────────────────────────────────────────────────────┘
           │
           ▼
┌──────────────────────────────────────────────────────────────────┐
│ DATABASE REMOVAL SUCCESS?                                        │
└──────────┬────────────────────────────────────────────────────────┘
           │
      ┌────┴────┐
      │          │
     YES        NO
      │          │
      ▼          ▼
┌──────────┐  ┌──────────────────┐
│ Delete   │  │ Return Error     │
│ File from│  │ (Don't delete    │
│ Disk     │  │  physical file)  │
└────┬─────┘  └────┬─────────────┘
     │             │
     ▼             ▼
┌──────────────────────────────────────────────────────────────────┐
│ RESPONSE                                                         │
├──────────────────────────────────────────────────────────────────┤
│ Success (200):                                                   │
│ {                                                                │
│   "success": true,                                              │
│   "message": "Media deleted successfully.",                     │
│   "images": [],                                                 │
│   "videos": []                                                  │
│ }                                                                │
│                                                                  │
│ Error (400/404):                                                │
│ {                                                                │
│   "success": false,                                             │
│   "message": "Image not found in product."                     │
│ }                                                                │
└──────────────────────────────────────────────────────────────────┘
```

---

## 4. File System State Transitions

### After POST (Add Media)

```
Before:
  Product: { images: [], videos: [] }
  Disk: empty

After:
  Product: { 
    images: ["/uploads/Images/uuid1.webp"],
    videos: ["/uploads/videos/uuid1.mp4"]
  }
  Disk:
    /uploads/Images/uuid1.webp
    /uploads/videos/uuid1.mp4
```

### After PATCH (Replace Media)

```
Before:
  Product: { images: ["/uploads/Images/old-uuid.webp"] }
  Disk: 
    /uploads/Images/old-uuid.webp

After:
  Product: { images: ["/uploads/Images/new-uuid.webp"] }
  Disk:
    /uploads/Images/new-uuid.webp  (old file deleted)
```

### After DELETE (Remove Media)

```
Before:
  Product: { images: ["/uploads/Images/uuid1.webp"] }
  Disk:
    /uploads/Images/uuid1.webp

After:
  Product: { images: [] }
  Disk: empty
```

---

## 5. Error Cleanup Scenarios

### Scenario 1: Product Not Found

```
POST Upload Files
      ↓
Save to Disk ✓
      ↓
Find Product ✗ (Not Found)
      ↓
Return 404 Error
      ↓
DELETE Uploaded Files ✓ (Cleanup)
```

### Scenario 2: Database Update Failed

```
POST Upload Files
      ↓
Save to Disk ✓
      ↓
Find Product ✓
      ↓
Update DB ✗ (Error)
      ↓
Return 500 Error
      ↓
DELETE Uploaded Files ✓ (Cleanup)
```

### Scenario 3: Validation Failed (PATCH)

```
PATCH Upload New File
      ↓
Save to Disk ✓
      ↓
Validate Body ✗ (Missing oldPath)
      ↓
Return 400 Error
      ↓
DELETE Uploaded File ✓ (Cleanup)
```

---

## 6. Access Control Matrix

```
                │ Customer │ Admin │ Public
─────────────────┼──────────┼───────┼────────
POST /media      │    ✗     │   ✓   │   ✗
PATCH /media     │    ✗     │   ✓   │   ✗
DELETE /media    │    ✗     │   ✓   │   ✗
─────────────────┼──────────┼───────┼────────
GET /uploads/*   │    ✓     │   ✓   │   ✓
```

---

## 7. Data Flow Summary

```
Client Request
     ↓
Authentication
     ↓
Authorization (Admin)
     ↓
File Processing (Multer)
     ↓
Validation (Joi)
     ↓
Business Logic
     ↓
Repository Operation
     ↓
Database Update
     ↓
Success? 
  ├─ YES: Return Response
  └─ NO: Cleanup + Error Response
```

