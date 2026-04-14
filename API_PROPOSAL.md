# مقترح تصميم API شجرة العائلة (Family Tree API Proposal)

## 1. جلب بيانات الشجرة (Get Full Tree)
هذا الـ API هو الذي سيستخدمه الفرونت اند لرسم الشجرة بالكامل عند فتح الصفحة.

*   **Endpoint:** `/api/v1/family-tree`
*   **Method:** `GET`
*   **Auth Headers:**
    ```
    Authorization: Bearer <TOKEN>
    ```

### Request Structure (الطلب)
لا يحتاج إلى `Body` لأنه `GET`. يمكن إضافة `Query Parameters` للفلترة إذا لزم الأمر:
*   `?depth=3` (اختياري: لجلب عدد محدد من الأجيال)
*   `?root_id=10` (اختياري: لجلب شجرة فرعية تبدأ من شخص معين)

### Response Structure (الاستجابة)
```json
{
  "status": "success",
  "code": 200,
  "message": "Tree data fetched successfully",
  "data": {
    "root_info": {
      "id": "root",
      "name": "الجد الأكبر (الجذر)",
      "total_descendants": 50
    },
    "nodes": [
      {
        "id": 1,
        "uuid": "550e8400-e29b-...",
        "parentId": null,
        "label": "أحمد محمد",
        "description": "الجد الأكبر",
        "type": "root",
        "metadata": {
          "birth_date": "1950-01-01",
          "generation": 1
        }
      },
      {
        "id": 2,
        "parentId": 1,
        "label": "محمد",
        "description": "الابن الأول",
        "type": "child",
        "metadata": {
          "generation": 2
        }
      },
      {
        "id": 3,
        "parentId": 2,
        "label": "عمر",
        "description": "حفيد",
        "type": "child",
        "metadata": {
          "generation": 3
        }
      }
    ]
  }
}
```

---

## 2. إضافة فرد جديد (Add Node)
*   **Endpoint:** `/api/v1/family-tree/nodes`
*   **Method:** `POST`

### Request Body
```json
{
  "parentId": 2,
  "label": "مولود جديد",
  "description": "ابن محمد الجديد",
  "attributes": {
    "birth_date": "2024-01-01"
  }
}
```

### Response
```json
{
  "status": "success",
  "data": {
    "id": 105,
    "parentId": 2,
    "label": "مولود جديد",
    "created_at": "2024-01-01T12:00:00Z"
  }
}
```

## ملاحظات للـ Backend Developer:
1.  **هيكلة البيانات**: يفضل إرسال البيانات كـ **Flat List** (قائمة مسطحة) تحتوي على `id` و `parentId` كما في المثال أعلاه. هذا يجعل التعامل مع قاعدة البيانات أسهل، والـ Frontend (عندنا) لديه دالة `convertToHierarchy` تقوم بتحويلها لشجرة.
2.  **الأداء**: لو الشجرة ضخمة جداً (آلاف العقد)، يفضل استخدام الـ `Lazy Loading` (جلب الابناء عند الضغط على الأب فقط).
