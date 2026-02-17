# 🔄 Swap Request System - Complete Guide

## Overview

A simple and efficient swap request system that allows users to propose item-to-item exchanges with each other.

---

## 📊 SwapRequest Model

```javascript
{
  requester: ObjectId,      // User who initiates the swap
  receiver: ObjectId,       // User who receives the swap request
  itemOffered: ObjectId,    // Item the requester offers
  itemRequested: ObjectId,  // Item the requester wants
  status: String,          // 'pending' | 'accepted' | 'refused'
  message: String,         // Optional message (max 500 chars)
  responseMessage: String, // Receiver's response (max 500 chars)
  respondedAt: Date,       // When receiver responded
  createdAt: Date,         // Auto-generated
  updatedAt: Date          // Auto-generated
}
```

### Status Values
- `pending` - Awaiting receiver's response
- `accepted` - Receiver accepted the swap
- `refused` - Receiver declined the swap

---

## 🔐 Authentication

**All endpoints require authentication.** Include JWT token in Authorization header:

```
Authorization: Bearer <your-jwt-token>
```

---

## 📍 API Endpoints

### Base URL
```
/api/v1/swap-requests
```

---

## 1️⃣ Create Swap Request

Create a new swap request to exchange items with another user.

**Endpoint:** `POST /api/v1/swap-requests`

**Authentication:** Required ✅

**Request Body:**

```json
{
  "itemOffered": "507f1f77bcf86cd799439011",
  "itemRequested": "507f1f77bcf86cd799439012",
  "message": "Hi! I'd love to swap my Nike shoes for your Adidas jacket. They're in great condition!"
}
```

**Example Request:**

```bash
curl -X POST http://localhost:5000/api/v1/swap-requests \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "itemOffered": "507f1f77bcf86cd799439011",
    "itemRequested": "507f1f77bcf86cd799439012",
    "message": "Hi! Would love to swap items with you!"
  }'
```

**Response (201):**

```json
{
  "success": true,
  "statusCode": 201,
  "message": "Demande d'échange créée avec succès",
  "data": {
    "_id": "507f1f77bcf86cd799439013",
    "requester": {
      "_id": "507f1f77bcf86cd799439014",
      "firstName": "John",
      "lastName": "Doe",
      "averageRating": 4.5,
      "profileImage": "profile.jpg"
    },
    "receiver": {
      "_id": "507f1f77bcf86cd799439015",
      "firstName": "Jane",
      "lastName": "Smith",
      "averageRating": 4.8,
      "profileImage": "jane.jpg"
    },
    "itemOffered": {
      "_id": "507f1f77bcf86cd799439011",
      "title": "Nike Running Shoes",
      "images": ["shoe1.jpg"],
      "price": 45.99,
      "brand": "Nike",
      "size": "M",
      "condition": "excellent"
    },
    "itemRequested": {
      "_id": "507f1f77bcf86cd799439012",
      "title": "Adidas Jacket",
      "images": ["jacket1.jpg"],
      "price": 50.00,
      "brand": "Adidas",
      "size": "L",
      "condition": "good"
    },
    "status": "pending",
    "message": "Hi! Would love to swap items with you!",
    "createdAt": "2026-02-17T10:00:00.000Z",
    "updatedAt": "2026-02-17T10:00:00.000Z"
  }
}
```

**Validation Rules:**
- ✅ Must own the offered item
- ✅ Offered item must be active and not sold
- ✅ Requested item must exist and be available
- ✅ Requested item must be exchangeable
- ✅ Cannot swap with yourself
- ✅ Cannot have duplicate pending requests for same items

**Error Responses:**

```json
// Don't own offered item (403)
{
  "success": false,
  "statusCode": 403,
  "message": "Vous ne pouvez offrir que vos propres articles"
}

// Item not available (400)
{
  "success": false,
  "statusCode": 400,
  "message": "L'article demandé n'est plus disponible"
}

// Trying to swap with yourself (400)
{
  "success": false,
  "statusCode": 400,
  "message": "Vous ne pouvez pas échanger avec vous-même"
}

// Duplicate request (409)
{
  "success": false,
  "statusCode": 409,
  "message": "Vous avez déjà une demande d'échange en attente pour ces articles"
}
```

---

## 2️⃣ Accept Swap Request

Accept an incoming swap request (receiver only).

**Endpoint:** `PATCH /api/v1/swap-requests/:id/accept`

**Authentication:** Required ✅ (Must be receiver)

**Request Body:**

```json
{
  "responseMessage": "Great! I'd love to swap with you. Let's arrange delivery."
}
```

**Example Request:**

```bash
curl -X PATCH http://localhost:5000/api/v1/swap-requests/507f1f77bcf86cd799439013/accept \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "responseMessage": "Sure! Let's do this swap."
  }'
```

**Response (200):**

```json
{
  "success": true,
  "statusCode": 200,
  "message": "Demande d'échange acceptée avec succès",
  "data": {
    "_id": "507f1f77bcf86cd799439013",
    "status": "accepted",
    "responseMessage": "Sure! Let's do this swap.",
    "respondedAt": "2026-02-17T11:00:00.000Z",
    // ... other fields
  }
}
```

**What Happens:**
- ✅ Swap request status changes to `accepted`
- ✅ Both items are marked as sold
- ✅ Both users' `exchangesCount` is incremented
- ✅ Response message is saved

**Error Responses:**

```json
// Not the receiver (403)
{
  "success": false,
  "statusCode": 403,
  "message": "Vous ne pouvez accepter que vos propres demandes"
}

// Already responded (400)
{
  "success": false,
  "statusCode": 400,
  "message": "Cette demande a déjà été traitée"
}

// Items no longer available (400)
{
  "success": false,
  "statusCode": 400,
  "message": "L'article offert n'est plus disponible"
}
```

---

## 3️⃣ Refuse Swap Request

Decline an incoming swap request (receiver only).

**Endpoint:** `PATCH /api/v1/swap-requests/:id/refuse`

**Authentication:** Required ✅ (Must be receiver)

**Request Body:**

```json
{
  "responseMessage": "Sorry, I'm not interested in this swap at the moment."
}
```

**Example Request:**

```bash
curl -X PATCH http://localhost:5000/api/v1/swap-requests/507f1f77bcf86cd799439013/refuse \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "responseMessage": "Thanks but not interested."
  }'
```

**Response (200):**

```json
{
  "success": true,
  "statusCode": 200,
  "message": "Demande d'échange refusée",
  "data": {
    "_id": "507f1f77bcf86cd799439013",
    "status": "refused",
    "responseMessage": "Thanks but not interested.",
    "respondedAt": "2026-02-17T11:00:00.000Z",
    // ... other fields
  }
}
```

**What Happens:**
- ✅ Swap request status changes to `refused`
- ✅ Response message is saved
- ✅ Items remain available for other swaps

---

## 4️⃣ Get My Swap Requests

Retrieve all your swap requests (sent and received).

**Endpoint:** `GET /api/v1/swap-requests/my-requests`

**Authentication:** Required ✅

**Query Parameters:**

| Parameter | Type | Description | Example |
|-----------|------|-------------|---------|
| `page` | Number | Page number (default: 1) | `?page=2` |
| `limit` | Number | Items per page (default: 10) | `?limit=20` |
| `type` | String | 'all', 'sent', or 'received' (default: 'all') | `?type=sent` |
| `status` | String | 'pending', 'accepted', or 'refused' | `?status=pending` |

**Example Requests:**

```bash
# Get all swap requests
GET /api/v1/swap-requests/my-requests

# Get only sent requests
GET /api/v1/swap-requests/my-requests?type=sent

# Get only received requests
GET /api/v1/swap-requests/my-requests?type=received

# Get only pending requests
GET /api/v1/swap-requests/my-requests?status=pending

# Get accepted requests I sent
GET /api/v1/swap-requests/my-requests?type=sent&status=accepted

# Paginated results
GET /api/v1/swap-requests/my-requests?page=2&limit=5
```

**Response (200):**

```json
{
  "success": true,
  "statusCode": 200,
  "message": "Demandes d'échange récupérées",
  "data": [
    {
      "_id": "507f1f77bcf86cd799439013",
      "requester": {
        "_id": "507f1f77bcf86cd799439014",
        "firstName": "John",
        "lastName": "Doe",
        "averageRating": 4.5
      },
      "receiver": {
        "_id": "507f1f77bcf86cd799439015",
        "firstName": "Jane",
        "lastName": "Smith",
        "averageRating": 4.8
      },
      "itemOffered": {
        "title": "Nike Running Shoes",
        "images": ["shoe1.jpg"],
        "price": 45.99
      },
      "itemRequested": {
        "title": "Adidas Jacket",
        "images": ["jacket1.jpg"],
        "price": 50.00
      },
      "status": "pending",
      "message": "Hi! Would love to swap!",
      "createdAt": "2026-02-17T10:00:00.000Z"
    }
    // ... more swap requests
  ],
  "pagination": {
    "page": 1,
    "limit": 10,
    "total": 15,
    "pages": 2
  }
}
```

---

## 5️⃣ Get Single Swap Request

Retrieve details of a specific swap request.

**Endpoint:** `GET /api/v1/swap-requests/:id`

**Authentication:** Required ✅ (Must be requester or receiver)

**Example Request:**

```bash
GET /api/v1/swap-requests/507f1f77bcf86cd799439013
```

**Response (200):**

```json
{
  "success": true,
  "statusCode": 200,
  "message": "Demande d'échange récupérée",
  "data": {
    "_id": "507f1f77bcf86cd799439013",
    "requester": {
      "_id": "507f1f77bcf86cd799439014",
      "firstName": "John",
      "lastName": "Doe",
      "averageRating": 4.5,
      "email": "john@example.com"
    },
    "receiver": {
      "_id": "507f1f77bcf86cd799439015",
      "firstName": "Jane",
      "lastName": "Smith",
      "averageRating": 4.8,
      "email": "jane@example.com"
    },
    "itemOffered": {
      "_id": "507f1f77bcf86cd799439011",
      "title": "Nike Running Shoes",
      "description": "Barely worn...",
      "images": ["shoe1.jpg"],
      "price": 45.99,
      "brand": "Nike",
      "size": "M",
      "condition": "excellent",
      "category": "shoes"
    },
    "itemRequested": {
      "_id": "507f1f77bcf86cd799439012",
      "title": "Adidas Jacket",
      "description": "Great jacket...",
      "images": ["jacket1.jpg"],
      "price": 50.00,
      "brand": "Adidas",
      "size": "L",
      "condition": "good",
      "category": "jackets"
    },
    "status": "pending",
    "message": "Hi! Would love to swap items with you!",
    "createdAt": "2026-02-17T10:00:00.000Z",
    "updatedAt": "2026-02-17T10:00:00.000Z"
  }
}
```

**Authorization:**
- Only the requester or receiver can view the swap request
- Others will get a 403 Forbidden error

---

## 6️⃣ Cancel Swap Request

Cancel a pending swap request (requester only).

**Endpoint:** `DELETE /api/v1/swap-requests/:id`

**Authentication:** Required ✅ (Must be requester)

**Example Request:**

```bash
curl -X DELETE http://localhost:5000/api/v1/swap-requests/507f1f77bcf86cd799439013 \
  -H "Authorization: Bearer YOUR_TOKEN"
```

**Response (200):**

```json
{
  "success": true,
  "statusCode": 200,
  "message": "Demande d'échange annulée avec succès"
}
```

**Rules:**
- ✅ Only requester can cancel
- ✅ Can only cancel pending requests
- ✅ Accepted/refused requests cannot be cancelled

**Error Responses:**

```json
// Not the requester (403)
{
  "success": false,
  "statusCode": 403,
  "message": "Vous ne pouvez annuler que vos propres demandes"
}

// Not pending (400)
{
  "success": false,
  "statusCode": 400,
  "message": "Vous ne pouvez annuler que les demandes en attente"
}
```

---

## 7️⃣ Get Item Swap Requests

Get all pending swap requests for a specific item you own.

**Endpoint:** `GET /api/v1/swap-requests/item/:itemId`

**Authentication:** Required ✅ (Must be item owner)

**Example Request:**

```bash
GET /api/v1/swap-requests/item/507f1f77bcf86cd799439012
```

**Response (200):**

```json
{
  "success": true,
  "statusCode": 200,
  "message": "Demandes d'échange pour cet article",
  "data": [
    {
      "_id": "507f1f77bcf86cd799439013",
      "requester": {
        "_id": "507f1f77bcf86cd799439014",
        "firstName": "John",
        "lastName": "Doe",
        "averageRating": 4.5
      },
      "itemOffered": {
        "title": "Nike Running Shoes",
        "images": ["shoe1.jpg"],
        "price": 45.99
      },
      "message": "Would love to swap!",
      "createdAt": "2026-02-17T10:00:00.000Z"
    }
    // ... more requests
  ]
}
```

**Use Case:**
Perfect for viewing all offers you've received for a specific item.

---

## 🎯 Workflow Examples

### Complete Swap Flow

```bash
# 1. User A creates a swap request
POST /api/v1/swap-requests
{
  "itemOffered": "A's item ID",
  "itemRequested": "B's item ID",
  "message": "Hi! Let's swap!"
}

# 2. User B views their received requests
GET /api/v1/swap-requests/my-requests?type=received&status=pending

# 3. User B accepts the swap
PATCH /api/v1/swap-requests/{id}/accept
{
  "responseMessage": "Great! Let's do it!"
}

# 4. Both items are marked as sold
# 5. Both users can now coordinate shipping/meeting
```

### Cancel a Request

```bash
# User A cancels their pending request
DELETE /api/v1/swap-requests/{id}
```

### Check Offers on Your Item

```bash
# See all pending offers for your specific item
GET /api/v1/swap-requests/item/{your-item-id}
```

---

## 🔒 Authorization Matrix

| Endpoint | Requester | Receiver | Other Users |
|----------|-----------|----------|-------------|
| Create Request | ✅ | ❌ | ❌ |
| Accept Request | ❌ | ✅ | ❌ |
| Refuse Request | ❌ | ✅ | ❌ |
| Cancel Request | ✅ | ❌ | ❌ |
| View Request | ✅ | ✅ | ❌ |
| My Requests | ✅ | ✅ | ✅ |
| Item Requests | Owner only | Owner only | ❌ |

---

## 📋 Status Transitions

```
pending → accepted  (receiver accepts)
pending → refused   (receiver refuses)
pending → deleted   (requester cancels)
```

**Note:** Once accepted or refused, status cannot be changed.

---

## 💡 Best Practices

### For Requesters:
1. ✅ Write a polite message explaining why you want to swap
2. ✅ Offer items of similar value
3. ✅ Check if the requested item is still available
4. ✅ Only send one request per item pair

### For Receivers:
1. ✅ Review the offered item carefully
2. ✅ Check the requester's rating
3. ✅ Respond promptly (accept or refuse)
4. ✅ Provide a clear response message

### General:
1. ✅ Keep items active and available
2. ✅ Update item status if no longer available
3. ✅ Communicate clearly in messages
4. ✅ Complete the exchange after accepting

---

## 🧪 Testing Examples

### Using cURL

```bash
# Create swap request
curl -X POST http://localhost:5000/api/v1/swap-requests \
  -H "Authorization: Bearer TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "itemOffered": "ITEM_ID_1",
    "itemRequested": "ITEM_ID_2",
    "message": "Want to swap!"
  }'

# Get my requests
curl -H "Authorization: Bearer TOKEN" \
  "http://localhost:5000/api/v1/swap-requests/my-requests?type=received&status=pending"

# Accept request
curl -X PATCH http://localhost:5000/api/v1/swap-requests/REQUEST_ID/accept \
  -H "Authorization: Bearer TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"responseMessage": "Accepted!"}'

# Refuse request
curl -X PATCH http://localhost:5000/api/v1/swap-requests/REQUEST_ID/refuse \
  -H "Authorization: Bearer TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"responseMessage": "Not interested."}'
```

### Using JavaScript (Fetch)

```javascript
// Create swap request
const createSwap = async (itemOffered, itemRequested, message) => {
  const response = await fetch('/api/v1/swap-requests', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${token}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({ itemOffered, itemRequested, message })
  });
  return await response.json();
};

// Get my requests
const getMyRequests = async (type = 'all', status = null) => {
  const params = new URLSearchParams({ type });
  if (status) params.append('status', status);
  
  const response = await fetch(`/api/v1/swap-requests/my-requests?${params}`, {
    headers: { 'Authorization': `Bearer ${token}` }
  });
  return await response.json();
};

// Accept swap
const acceptSwap = async (requestId, responseMessage) => {
  const response = await fetch(`/api/v1/swap-requests/${requestId}/accept`, {
    method: 'PATCH',
    headers: {
      'Authorization': `Bearer ${token}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({ responseMessage })
  });
  return await response.json();
};
```

---

## 🎨 Frontend Integration Example

### React Component

```jsx
import { useState, useEffect } from 'react';

function SwapRequests() {
  const [requests, setRequests] = useState([]);
  const [type, setType] = useState('all');

  useEffect(() => {
    fetchRequests();
  }, [type]);

  const fetchRequests = async () => {
    const response = await fetch(
      `/api/v1/swap-requests/my-requests?type=${type}`,
      {
        headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` }
      }
    );
    const data = await response.json();
    setRequests(data.data);
  };

  const handleAccept = async (requestId) => {
    await fetch(`/api/v1/swap-requests/${requestId}/accept`, {
      method: 'PATCH',
      headers: {
        'Authorization': `Bearer ${localStorage.getItem('token')}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ responseMessage: 'Accepted!' })
    });
    fetchRequests();
  };

  const handleRefuse = async (requestId) => {
    await fetch(`/api/v1/swap-requests/${requestId}/refuse`, {
      method: 'PATCH',
      headers: {
        'Authorization': `Bearer ${localStorage.getItem('token')}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ responseMessage: 'Not interested.' })
    });
    fetchRequests();
  };

  return (
    <div>
      <select value={type} onChange={(e) => setType(e.target.value)}>
        <option value="all">All Requests</option>
        <option value="sent">Sent</option>
        <option value="received">Received</option>
      </select>

      {requests.map(request => (
        <div key={request._id}>
          <h3>{request.itemOffered.title} ↔️ {request.itemRequested.title}</h3>
          <p>Status: {request.status}</p>
          <p>Message: {request.message}</p>
          
          {request.status === 'pending' && type === 'received' && (
            <div>
              <button onClick={() => handleAccept(request._id)}>Accept</button>
              <button onClick={() => handleRefuse(request._id)}>Refuse</button>
            </div>
          )}
        </div>
      ))}
    </div>
  );
}
```

---

## ✅ Summary

Your swap request system includes:

- ✅ **SwapRequest model** with all required fields
- ✅ **Complete CRUD operations** (Create, Accept, Refuse, Cancel)
- ✅ **Get my requests** with filtering (sent/received, status)
- ✅ **Get item requests** to see offers on your items
- ✅ **Full authentication protection** on all routes
- ✅ **Authorization checks** (only requester/receiver can act)
- ✅ **Automatic item status updates** (mark as sold when accepted)
- ✅ **User statistics tracking** (exchangesCount updated)
- ✅ **Duplicate prevention** (no multiple pending requests for same items)
- ✅ **Comprehensive validation** for all operations
- ✅ **Clean controller structure** with proper error handling
- ✅ **Database indexes** for optimal performance

The system is production-ready and fully integrated with your authentication middleware! 🚀
