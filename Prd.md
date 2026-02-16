📄 PRODUCT REQUIREMENTS DOCUMENT
CINEDNA
Decode Your Cinematic Identity
1. Executive Summary

CINEDNA is a modern cinematic identity platform that reimagines movie discovery and cataloging. It replaces static, database-style browsing (IMDb) with a visually immersive, personalized, and data-intelligent experience.

The product combines:

OTT-style discovery

Identity-driven analytics

Subtle personalization

Premium dark UI

Elegant motion design

It is not a streaming service.
It is not a movie diary clone.
It is a cinematic taste engine.

2. Product Vision

To transform movie tracking into a visual reflection of personal taste.

Users don’t just log movies.

They discover patterns.
They compare identities.
They understand their cinematic DNA.

3. Target User

Digital-native streaming users (18–30):

Heavy Netflix/Prime consumers

Visually driven

Appreciate good design

Curious about their own taste patterns

Enjoy personalization without gamified noise

Secondary:

Recruiters evaluating product thinking

Developers assessing architecture quality

4. Core Product Pillars
Pillar 1: Cinematic Discovery (Homepage)
Objective

Make browsing feel like streaming — even though nothing is streamed.

Layout Structure

Hero Section (Dynamic Backdrop)

Large cinematic background image

Movie title

Short synopsis

Quick Rate button

Add to Watchlist button

“Why this matches you” explanation

Horizontal Scroll Sections

Trending Now

Top Rated

Because You Rated X

Hidden Gems in Your Top Genre

Popular This Week

Your Watchlist

Interaction Rules

Hover scale (1.05)

Soft glow shadow

Smooth horizontal drag scroll

Blur/fade modal on click

No cluttered overlays

Design must feel premium, controlled, immersive.

Pillar 2: Cinematic DNA Profile (Core Feature)

The profile is the emotional and visual centerpiece.

Top Section

Avatar

Username

Cinematic Aura (AI-generated summary)

Compatibility badge (e.g., “84% Match with Alex”)

Core Visual: Cinematic DNA Orb

A dynamic radial gradient visualization that shifts based on:

Genre distribution

Rating tendencies

Mood patterns

Subtle animated pulse.
No cyberpunk neon overload.

This is the brand signature.

Analytics Sections

Genre Radar Chart

Watch Timeline (Year Distribution)

Favorite Decade

Top Directors

Most Watched Actors

Recently Rated Grid

Charts animate in on load.
Minimal color noise.
Clean typography.

Pillar 3: Elegant Cataloging System

Logging must feel frictionless.

Features

1–10 slider rating

Optional short review

Quick-add watchlist

Mood tag (optional)

Instant UI feedback

No long forms.
No clutter.
No mandatory essays.

Pillar 4: Smart Recommendation Engine (v1)
Logic

Score calculation based on:

Genre match weight (40%)

Rating similarity (25%)

Actor/director recurrence (20%)

Popularity dampener (15%)

Uses TMDB “similar” and “discover” endpoints.

Displayed as:

“Because you loved Prisoners”

“High match for your Thriller bias”

“82% aligned with your taste”

Pillar 5: Subtle Motivation

No childish XP bars.

Instead:

Watch streak counter

Taste evolution indicator

Milestone animations

Country exploration tracker

Examples:

“You’ve explored 12 countries.”

“Your taste expanded into Documentary this month.”

Encouragement, not gamification noise.

5. Information Architecture

Pages:

Landing Page

Authentication

Homepage

Movie Detail Modal/Page

Profile Page

Compare Users Page

Settings

Navigation:

Top fixed nav

Minimal links

Search centered

Profile dropdown right-aligned

6. Design System
Color System

Primary Background:

#0B0F14

#141A22

Card Layer:

Slightly lighter dark

Accent:

Muted electric violet-blue gradient

Data Charts:

Cohesive tonal palette

No rainbow saturation

Typography

Primary:

Inter / General Sans / Satoshi

Hierarchy:

Large cinematic headers

Bold section titles

Clean body copy

Generous spacing

Motion System

Framer Motion powered.

Rules:

150–250ms duration

Ease-in-out curves

Subtle fade-slide transitions

No exaggerated bounce

Card hover: scale + soft shadow bloom

Motion creates attention — not loud color.

7. Technical Architecture

Frontend:

Vite

React

Tailwind CSS

Framer Motion

React Query

Recharts

Backend:

Supabase

PostgreSQL

Row-Level Security

API:

TMDB via secure server proxy

API key never exposed client-side

Deployment:

Vercel

8. Database Schema (Simplified)

Users:

id

username

email

created_at

Logs:

id

user_id

tmdb_id

rating

review

watched_date

Follows:

follower_id

following_id

Compatibility:

user_id

compared_user_id

similarity_score

9. MVP Scope (Strict)

Must ship:

Auth

TMDB integration

Homepage hero

Horizontal carousels

Movie detail modal

Rating system

Watchlist

Profile with:

Radar chart

DNA Orb

Compatibility %

Basic recommendation logic

Clean dark UI

Smooth animations

Everything else is optional.

10. Portfolio Presentation Strategy

This project should be presented as:

“Reimagining IMDb for the Streaming Era”

Case study sections:

Problem

Product Thesis

Design System

Identity Engine

Recommendation Logic

Final UI

Technical Architecture

Tradeoffs & Next Steps

This signals senior-level thinking.

11. Success Criteria

The website should:

Feel premium

Feel cohesive

Feel intentional

Avoid feature clutter

Demonstrate data logic

Be fully deployable

Be responsive

Be visually consistent

If someone lands on it and says:

“This feels like a real product.”

You’ve won.