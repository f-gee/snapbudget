# AI Budget Tracker

A personal expense tracking application featuring automated receipt OCR parsing, budget threshold controls, category spend analytics, and personalized AI savings advice.

## Prerequisites

- Node.js (v18 or higher)
- Gemini API Key (`GEMINI_API_KEY`)

## Setup & Running Locally

### 1. Install Dependencies
```bash
npm install
```

### 2. Configure Environment Variables
Create a `.env` file in the project root directory and add your Gemini API key:
```env
GEMINI_API_KEY=your_gemini_api_key_here
```

### 3. Start Development Server
```bash
npm run dev
```
Open [http://localhost:3000](http://localhost:3000) in your browser.

## Building for Production

### 1. Build the Application
```bash
npm run build
```

### 2. Start Production Server
```bash
npm run start
```

