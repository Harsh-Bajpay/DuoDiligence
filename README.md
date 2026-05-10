# DuoDiligence 🚀

![License](https://img.shields.io/badge/License-Copyrighted-blue.svg)
![TypeScript](https://img.shields.io/badge/TypeScript-007ACC?style=flat&logo=typescript&logoColor=white)
![Express.js](https://img.shields.io/badge/Express.js-404D59?style=flat)
![Vite](https://img.shields.io/badge/Vite-B73BFE?style=flat&logo=vite&logoColor=FFD62E)
![React](https://img.shields.io/badge/React-20232A?style=flat&logo=react&logoColor=61DAFB)

DuoDiligence is an intelligent, automated due diligence platform powered by Google's Gemini models and web scraping tools. It provides dynamic generation of company risk profiles, technical health scores, and executive summaries to assist investors, analysts, and researchers in evaluating organizations comprehensively.

## ✨ Features

- **Automated Due Diligence**: Enter a company name and URL to generate a comprehensive, structured markdown report instantly.
- **LLM-Powered Insights**: Integrates with Gemini 2.5 Pro and Gemini 2.5 Flash for rapid evaluation and deep analytical reporting.
- **Real-Time Streaming**: Server-Sent Events (SSE) provide live updates to the user interface as analysis steps complete.
- **Enterprise-Grade Security**: Includes rate limiting, robust input validation (`zod`), helmet headers, and robust CORS management to prevent abuse and prompt-injection attacks.
- **Serverless Ready**: Fully configured and ready for 1-click deployment on Vercel as an Express Serverless Function alongside a static React/Vite frontend.

## 🛠️ Tech Stack

- **Frontend**: React 19, Vite, Tailwind CSS, Lucide React, Recharts, Framer Motion
- **Backend**: Node.js, Express.js
- **AI Integration**: Google GenAI (`@google/genai`)
- **Security & Validation**: Zod, Express Rate Limit, Helmet

## 🚀 Getting Started

### Prerequisites

- Node.js (v18 or higher)
- A Google Gemini API Key

### Installation

1. **Clone the repository**
   ```bash
   git clone https://github.com/Harsh-Bajpay/DuoDiligence.git
   cd DuoDiligence
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Configure Environment Variables**
   Create a `.env` file in the root directory and add your API key:
   ```env
   GEMINI_API_KEY=your_gemini_api_key_here
   ```

4. **Run the Development Server**
   ```bash
   npm run dev
   ```
   The application will be available at `http://localhost:3000`.

## 📦 Deployment (Vercel)

This project is pre-configured for deployment on Vercel.

1. Connect your GitHub repository to Vercel.
2. Vercel will automatically detect the Vite setup and install the dependencies.
3. Ensure you add `GEMINI_API_KEY` to the Environment Variables settings in Vercel before deploying.
4. The `vercel.json` configuration will automatically route your backend Serverless Functions!

## 📄 License

Copyright (c) 2026 Harsh Bajpay. All rights reserved.
This project is proprietary and may not be reproduced, distributed, or modified without explicit permission. See the [LICENSE](./LICENSE) file for more details.
