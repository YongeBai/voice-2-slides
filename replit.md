# Voice-to-Slide Generator

## Overview

This is a full-stack web application that transforms spoken audio into polished presentation slides. Users can upload audio files or record directly in their browser (up to 3 minutes), and the system uses AI to transcribe the audio, analyze the content, and generate a structured slide deck with speaker notes. The application provides a seamless three-stage user experience: Input → Processing → Presentation, with the ability to export the final presentation as a PDF.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture
- **Framework**: React with TypeScript using Vite for fast development and building
- **Styling**: Tailwind CSS with shadcn/ui component library for consistent, modern UI
- **State Management**: Local React state for application flow (input, processing, presentation states)
- **Audio Handling**: Browser-native MediaRecorder API for microphone recording, with 3-minute time limits and file upload support for MP3, WAV, and M4A formats
- **PDF Generation**: Client-side PDF creation using jsPDF and html2canvas libraries to capture slide content and convert to downloadable documents
- **Query Management**: TanStack Query for API communication and data fetching

### Backend Architecture
- **Framework**: Express.js with TypeScript running on Node.js
- **File Upload**: Multer middleware for handling multipart form data with 10MB file size limits and audio format validation
- **API Design**: RESTful single endpoint (`POST /api/generate`) that orchestrates the entire AI workflow
- **Error Handling**: Centralized error middleware with proper HTTP status codes and user-friendly error messages
- **Development Tools**: Vite integration for hot reloading and development server proxying

### Data Storage Solutions
- **Database**: PostgreSQL with Drizzle ORM for persistent presentation storage
- **Current Implementation**: Database-backed storage for all generated presentations with CRUD operations
- **Session Management**: No user sessions required; presentations are stored and accessible to all users

### AI Integration Architecture
- **Primary AI Service**: Google Gemini AI (gemini-2.5-flash model) for multimodal processing
- **Workflow**: Single API call combining audio transcription and content structuring in one request
- **Prompt Engineering**: Structured prompts that instruct the AI to act as a presentation expert, transcribe audio, and return JSON-formatted slide data
- **Response Validation**: Zod schema validation to ensure AI responses match expected slide structure

### Data Flow Architecture
1. **Audio Input**: Client captures/uploads audio → validates format and size
2. **Processing**: Audio sent as base64 to backend → Gemini AI processes → structured JSON response
3. **Validation**: Server validates AI response against schema → saves to database → returns to client
4. **Presentation**: Client renders slides with navigation and speaker notes
5. **Export**: Client-side PDF generation and Google Slides script export
6. **Storage**: All presentations saved to PostgreSQL database with CRUD API endpoints

### Component Architecture
- **AudioInput**: Handles both file upload and browser recording with visual feedback
- **ProcessingView**: Displays animated loading states with step-by-step progress indicators
- **PresentationView**: Slide navigation system with current slide display, speaker notes, PDF export, and Google Slides export
- **SavedPresentations**: Browse, view, and manage previously created presentations
- **Shared Schema**: TypeScript types shared between client and server for type safety

### Development and Build Architecture
- **Monorepo Structure**: Client and server code in same repository with shared types
- **Build Process**: Vite builds client assets, esbuild bundles server for production
- **Development**: Concurrent client and server development with hot reloading
- **Type Safety**: Strict TypeScript configuration across all layers

## External Dependencies

### AI Services
- **Google Gemini AI**: Primary AI service for audio transcription and content generation using the `@google/genai` SDK
- **Model**: gemini-2.5-flash for multimodal audio and text processing

### Database and ORM
- **Neon Database**: PostgreSQL hosting service (configured via `@neondatabase/serverless`)
- **Drizzle ORM**: Type-safe database queries and schema management with `drizzle-orm` and `drizzle-kit`

### Frontend UI Libraries
- **Radix UI**: Comprehensive set of unstyled, accessible UI primitives (`@radix-ui/react-*` packages)
- **Tailwind CSS**: Utility-first CSS framework for styling
- **shadcn/ui**: Pre-built component library built on Radix UI and Tailwind CSS

### File Processing Libraries
- **Multer**: Node.js middleware for handling multipart/form-data file uploads
- **jsPDF**: Client-side PDF generation library
- **html2canvas**: HTML to canvas conversion for PDF export functionality

### Development and Build Tools
- **Vite**: Frontend build tool and development server
- **esbuild**: Fast JavaScript/TypeScript bundler for server-side code
- **TypeScript**: Type-safe JavaScript development across frontend and backend

### HTTP and Communication
- **TanStack Query**: Data fetching and state management for API calls
- **Express.js**: Web application framework for Node.js backend

### Date and Utility Libraries
- **date-fns**: Date utility library for formatting and manipulation
- **clsx/tailwind-merge**: Utility functions for conditional CSS class management
- **Zod**: TypeScript-first schema validation library

### Development Environment
- **Replit Integration**: Special plugins and configurations for Replit development environment
- **PostCSS**: CSS processing with Autoprefixer for browser compatibility