# Firebase Setup Guide

## Step 1: Create Firebase Project

1. Go to https://console.firebase.google.com/
2. Click "Add project" or select an existing project
3. Follow the setup wizard
4. Enable Authentication:
   - Go to Authentication → Sign-in method
   - Enable "Email/Password"

## Step 2: Create Firestore Database

1. Go to Firestore Database in Firebase Console
2. Click "Create database"
3. Start in "test mode" (we'll add security rules later)
4. Choose a location closest to you

## Step 3: Get Firebase Configuration

1. Go to Project Settings (gear icon)
2. Scroll down to "Your apps"
3. Click the web icon (`</>`)
4. Register your app
5. Copy the Firebase configuration object

## Step 4: Update Environment Variables

Create/update `.env` file in the `myapp` folder:

```env
VITE_FIREBASE_API_KEY=your-api-key
VITE_FIREBASE_AUTH_DOMAIN=your-project.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=your-project-id
VITE_FIREBASE_STORAGE_BUCKET=your-project.appspot.com
VITE_FIREBASE_MESSAGING_SENDER_ID=your-sender-id
VITE_FIREBASE_APP_ID=your-app-id
```

## Step 5: Install Dependencies

```bash
npm install
```

## Step 6: Set Up Firestore Security Rules

Go to Firestore Database → Rules and add:

```javascript
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    // Profiles collection
    match /profiles/{userId} {
      allow read: if request.auth != null;
      allow write: if request.auth != null && request.auth.uid == userId;
    }
    
    // Community posts
    match /community_posts/{postId} {
      allow read: if request.auth != null;
      allow create: if request.auth != null && request.resource.data.user_id == request.auth.uid;
      allow update, delete: if request.auth != null && resource.data.user_id == request.auth.uid;
    }
    
    // Post likes
    match /post_likes/{likeId} {
      allow read: if request.auth != null;
      allow write: if request.auth != null && request.resource.data.user_id == request.auth.uid;
    }
    
    // Stories
    match /stories/{storyId} {
      allow read: if request.auth != null;
      allow create: if request.auth != null && request.resource.data.user_id == request.auth.uid;
      allow update, delete: if request.auth != null && resource.data.user_id == request.auth.uid;
    }
    
    // Ships
    match /ships/{shipId} {
      allow read: if request.auth != null;
      allow write: if false; // Only admins can create ships (update later)
    }
    
    // Ship votes
    match /ship_votes/{voteId} {
      allow read: if request.auth != null;
      allow write: if request.auth != null && request.resource.data.user_id == request.auth.uid;
    }
  }
}
```

## Step 7: Restart Dev Server

```bash
npm run dev
```

## Migration Notes

- All Supabase queries have been replaced with Firestore queries
- Authentication now uses Firebase Auth
- Database operations use Firestore collections
- Timestamps are stored as ISO strings (Firestore Timestamp compatible)

