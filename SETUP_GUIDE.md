# BLVerse Database Setup Guide

## Step 1: Update Environment Variables

1. Create a `.env` file in the `myapp` folder (if it doesn't exist)
2. Add your new Supabase credentials:

```env
VITE_SUPABASE_URL=https://your-project-id.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-key-here
```

**To find these:**
- Go to your Supabase Dashboard
- Select your project
- Go to Settings → API
- Copy the "Project URL" → `VITE_SUPABASE_URL`
- Copy the "anon public" key → `VITE_SUPABASE_ANON_KEY`

## Step 2: Run Migration in Supabase

1. Go to your Supabase Dashboard
2. Click on "SQL Editor" in the left sidebar
3. Click "New query"
4. Copy the entire contents of `src/migration/20251114204440_create_blverse_schema.sql`
5. Paste it into the SQL Editor
6. Click "Run" (or press Ctrl+Enter)
7. Wait for it to complete - you should see "Success. No rows returned"

## Step 3: Verify Tables Were Created

1. In Supabase Dashboard, go to "Table Editor"
2. You should see these tables:
   - `profiles`
   - `community_posts`
   - `post_likes`
   - `post_comments`
   - And others...

## Step 4: Verify RLS Policies

1. In Supabase Dashboard, go to "Authentication" → "Policies"
2. Select `community_posts` table
3. You should see these policies:
   - "Posts are viewable by everyone" (SELECT)
   - "Users can create posts" (INSERT)
   - "Users can update their own posts" (UPDATE)
   - "Users can delete their own posts" (DELETE)

## Step 5: Restart Your Dev Server

After updating `.env`:
1. Stop your dev server (Ctrl+C)
2. Start it again: `npm run dev`
3. Hard refresh your browser (Ctrl+Shift+R)

## Troubleshooting

### If posts still don't load:
- Check browser console for errors
- Verify your `.env` file is in the `myapp` folder (not root)
- Make sure you restarted the dev server after changing `.env`
- Check Supabase Dashboard → Settings → API to verify your project is active

### If you get permission errors:
- Make sure RLS policies are created (Step 4)
- Verify you're signed in (check if user ID appears in console)

### If tables don't exist:
- Re-run the migration SQL (Step 2)
- Check SQL Editor for any error messages

