# Flex Living Reviews Dashboard - API Documentation

## 📋 Overview

The Flex Living Reviews Dashboard API provides comprehensive endpoints for managing property reviews, integrating with multiple review sources, and displaying reviews to both managers and the public.

**Base URL**: `http://localhost:3001/api`  
**Authentication**: Currently no authentication required (JWT implementation ready)  
**Rate Limiting**: 100 requests per 15 minutes per IP  
**Response Format**: JSON

---

## 🏗️ API Structure

### Response Format

All API responses follow a consistent structure:

```json
{
  "status": "success" | "error",
  "result": any,
  "pagination": {
    "page": number,
    "limit": number,
    "total": number,
    "totalPages": number
  },
  "error": {
    "message": "string",
    "status": number,
    "details": any
  }
}
```

### Error Handling

- **400**: Bad Request - Invalid parameters or request body
- **401**: Unauthorized - Authentication required (when implemented)
- **403**: Forbidden - Insufficient permissions
- **404**: Not Found - Resource doesn't exist
- **429**: Too Many Requests - Rate limit exceeded
- **500**: Internal Server Error - Server error

---

## 🏠 Properties API

### Get All Properties

Retrieve all properties with review statistics.

```http
GET /api/properties
```

**Response:**
```json
{
  "status": "success",
  "result": [
    {
      "id": "prop_123",
      "name": "2B N1 A - 29 Shoreditch Heights",
      "address": "29 Shoreditch Heights, London E1 6PG",
      "status": "active",
      "createdAt": "2024-01-01T00:00:00.000Z",
      "updatedAt": "2024-01-15T10:30:00.000Z",
      "reviewStats": {
        "totalReviews": 25,
        "selectedReviews": 18,
        "averageRating": 4.6,
        "categoryAverages": [
          {
            "category": "cleanliness",
            "average": 4.8,
            "count": 25
          }
        ],
        "channelDistribution": [
          {
            "channel": "airbnb",
            "count": 15,
            "percentage": 60
          }
        ],
        "ratingDistribution": {
          "1": 0, "2": 1, "3": 2, "4": 7, "5": 15
        }
      }
    }
  ]
}
```

### Get Property by ID

Retrieve detailed information for a specific property.

```http
GET /api/properties/:id
```

**Parameters:**
- `id` (string): Property ID

**Response:** Same as individual property object above

**Error Responses:**
- `404`: Property not found

---

## 📝 Reviews API

### Get Hostaway Reviews

Retrieve reviews from Hostaway (or mock data) with pagination and filtering.

```http
GET /api/reviews/hostaway?page=1&limit=10&propertyId=prop_123
```

**Query Parameters:**
- `page` (number, optional): Page number (default: 1)
- `limit` (number, optional): Items per page (default: 10, max: 100)
- `propertyId` (string, optional): Filter by property ID
- `minRating` (number, optional): Minimum rating filter
- `maxRating` (number, optional): Maximum rating filter
- `channel` (string, optional): Filter by channel (airbnb, booking, etc.)
- `startDate` (string, optional): Filter from date (ISO format)
- `endDate` (string, optional): Filter to date (ISO format)

**Response:**
```json
{
  "status": "success",
  "result": [
    {
      "id": "review_456",
      "type": "guest-to-host",
      "status": "published",
      "rating": 5,
      "publicReview": "Amazing property with great location!",
      "reviewCategory": [
        {
          "category": "cleanliness",
          "rating": 5
        }
      ],
      "submittedAt": "2024-01-15T14:30:00.000Z",
      "guestName": "John D.",
      "listingName": "2B N1 A - 29 Shoreditch Heights",
      "channel": "airbnb",
      "stayDate": "2024-01-10T00:00:00.000Z",
      "selectedForDisplay": true
    }
  ],
  "pagination": {
    "page": 1,
    "limit": 10,
    "total": 25,
    "totalPages": 3
  }
}
```

### Get Property Reviews

Get all reviews for a specific property with statistics.

```http
GET /api/reviews/:propertyId?page=1&limit=20
```

**Parameters:**
- `propertyId` (string): Property ID

**Query Parameters:** Same as Hostaway reviews

**Response:**
```json
{
  "status": "success",
  "result": {
    "reviews": [
      // Array of review objects (same structure as above)
    ],
    "statistics": {
      "totalReviews": 25,
      "averageRating": 4.6,
      "ratingDistribution": { "1": 0, "2": 1, "3": 2, "4": 7, "5": 15 },
      "categoryAverages": [
        // Category statistics
      ]
    }
  },
  "pagination": {
    // Pagination info
  }
}
```

### Get Public Reviews

Retrieve only approved reviews for public display.

```http
GET /api/reviews/public/:propertyId?page=1&limit=10
```

**Parameters:** Same as property reviews

**Response:** Same structure, but only includes reviews with `selectedForDisplay: true`

### Toggle Review Display Status

Update whether a review should be displayed publicly.

```http
PATCH /api/reviews/:reviewId/display
```

**Parameters:**
- `reviewId` (string): Review ID

**Request Body:**
```json
{
  "selectedForDisplay": true
}
```

**Response:**
```json
{
  "status": "success",
  "message": "Review display status updated successfully"
}
```

---

## 🌍 Google Places API

### Test API Connection

Test Google Places API connectivity and authentication.

```http
GET /api/google-places/test
```

**Response:**
```json
{
  "success": true,
  "message": "Google Places API connection successful",
  "rateLimit": {
    "remaining": 999,
    "resetTime": "2024-01-16T00:00:00.000Z"
  },
  "timestamp": "2024-01-15T15:30:00.000Z"
}
```

### Get API Information

Retrieve Google Places API limitations, costs, and recommendations.

```http
GET /api/google-places/info
```

**Response:**
```json
{
  "success": true,
  "message": "Google Places API information",
  "data": {
    "limitations": [
      "Google Places API returns maximum 5 reviews per place",
      "Reviews are limited to the most helpful ones selected by Google",
      // ... more limitations
    ],
    "costs": [
      "Text Search: $32 per 1000 requests",
      "Place Details: $17 per 1000 requests",
      // ... more cost info
    ],
    "recommendations": [
      "Cache Place IDs to avoid repeated searches",
      "Implement intelligent retry logic for rate limiting",
      // ... more recommendations
    ]
  }
}
```

### Map Properties to Google Places

Map all properties in database to Google Place IDs.

```http
POST /api/google-places/map-properties
```

**Response:**
```json
{
  "success": true,
  "message": "Mapped 4 of 5 properties",
  "data": {
    "total": 5,
    "successful": 4,
    "failed": 1,
    "mappings": [
      {
        "propertyId": "prop_123",
        "propertyName": "Test Hotel",
        "propertyAddress": "123 Test St, London",
        "placeId": "ChIJxxx...",
        "lastUpdated": "2024-01-15T15:30:00.000Z"
      }
    ],
    "summary": {
      "successfulMappings": [
        // Successful mappings
      ],
      "failedMappings": [
        "Property Name That Wasn't Found"
      ]
    }
  }
}
```

### Search Places

Search for places by query string.

```http
GET /api/google-places/search?query=hotel+london+shoreditch
```

**Query Parameters:**
- `query` (string, required): Search query

**Response:**
```json
{
  "success": true,
  "message": "Found 3 places for query: hotel london shoreditch",
  "data": [
    {
      "place_id": "ChIJxxx...",
      "name": "Example Hotel",
      "formatted_address": "123 Example St, London, UK",
      "rating": 4.5,
      "user_ratings_total": 150
    }
  ]
}
```

### Get Google Reviews

Fetch Google reviews for a specific place.

```http
GET /api/google-places/reviews/:placeId
```

**Parameters:**
- `placeId` (string): Google Place ID

**Response:**
```json
{
  "success": true,
  "message": "Found 5 reviews for place",
  "data": {
    "place": {
      "name": "Example Hotel",
      "address": "123 Example St, London, UK",
      "rating": 4.5,
      "totalReviews": 150
    },
    "reviews": [
      {
        "author_name": "John Smith",
        "author_url": "https://...",
        "language": "en",
        "profile_photo_url": "https://...",
        "rating": 5,
        "relative_time_description": "2 weeks ago",
        "text": "Excellent hotel with great service!",
        "time": 1705234800
      }
    ]
  }
}
```

---

## 🏥 Health Check

### System Health

Check system health and API status.

```http
GET /health
```

**Response:**
```json
{
  "status": "OK",
  "timestamp": "2024-01-15T15:30:00.000Z",
  "environment": "development",
  "database": "connected"
}
```

---

## 📊 Usage Examples

### Complete Property Management Flow

```javascript
// 1. Get all properties
const properties = await fetch('/api/properties').then(r => r.json());

// 2. Get reviews for a property
const propertyId = properties.result[0].id;
const reviews = await fetch(`/api/reviews/${propertyId}?page=1&limit=20`)
  .then(r => r.json());

// 3. Toggle review visibility
const reviewId = reviews.result.reviews[0].id;
await fetch(`/api/reviews/${reviewId}/display`, {
  method: 'PATCH',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ selectedForDisplay: false })
});

// 4. Get public reviews (should exclude the toggled review)
const publicReviews = await fetch(`/api/reviews/public/${propertyId}`)
  .then(r => r.json());
```

### Google Places Integration

```javascript
// 1. Test API connection
const connection = await fetch('/api/google-places/test').then(r => r.json());

// 2. Get API information
const info = await fetch('/api/google-places/info').then(r => r.json());

// 3. Map properties to Google Places
const mapping = await fetch('/api/google-places/map-properties', {
  method: 'POST'
}).then(r => r.json());

// 4. Fetch Google reviews for a place
const placeId = mapping.data.mappings[0].placeId;
const googleReviews = await fetch(`/api/google-places/reviews/${placeId}`)
  .then(r => r.json());
```

---

## 🚀 Deployment Notes

- **Environment Variables**: Ensure all required environment variables are set
- **Database**: Run `npx prisma migrate deploy` before starting
- **Seeding**: Use `npm run seed` to populate initial data
- **Rate Limiting**: Configured for production use, adjust as needed
- **Monitoring**: Use `/health` endpoint for health checks
- **Scaling**: Stateless design allows horizontal scaling

---

## 📚 Additional Resources

- [Project Setup Guide](./SETUP.md)
- [Google Places Integration Guide](./google-places-integration.md)
- [Tech Stack Documentation](./TECH_STACK.md)
- [Deployment Guide](./DEPLOYMENT.md)
