import OpenAI from 'openai';

export const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

export type ExtractedJob = {
  title: string;
  url: string | null;
  type: 'fulltime' | 'intern' | 'unknown';
};

export type ScraperResult = {
  jobs: ExtractedJob[];
  hasMorePages: boolean;
  nextPageUrl: string | null;
  subpageUrls: string[];
};

export async function extractJobsFromContent(
  html: string,
  pageUrl: string,
  screenshotBase64?: string
): Promise<ScraperResult> {
  const messages: OpenAI.Chat.ChatCompletionMessageParam[] = [
    {
      role: 'system',
      content: `You are a job listing extractor. Analyze career pages and extract all job listings.
      
Your task:
1. Extract ALL job listings visible on the page
2. Identify if each job is fulltime, intern/internship, or unknown
3. Detect if there are more pages (pagination, "load more", "next" buttons)
4. Detect links to subpages that might contain more jobs (e.g., "View all positions", "See all jobs", category links)

Return JSON in this exact format:
{
  "jobs": [
    {"title": "Software Engineer", "url": "https://...", "type": "fulltime"},
    {"title": "Summer Intern", "url": "https://...", "type": "intern"}
  ],
  "hasMorePages": true/false,
  "nextPageUrl": "https://..." or null,
  "subpageUrls": ["https://...", "https://..."]
}

Rules:
- If a job title contains "intern", "internship", "co-op", mark type as "intern"
- If a job title contains "senior", "lead", "manager", "director", or appears to be full-time, mark as "fulltime"
- Otherwise mark as "unknown"
- For URLs, return absolute URLs (combine with base URL if relative)
- Be thorough - extract EVERY job listing you can find
- Include links in subpageUrls if they might lead to more job listings`
    },
    {
      role: 'user',
      content: screenshotBase64 
        ? [
            { type: 'text' as const, text: `Page URL: ${pageUrl}\n\nHTML content:\n${html.slice(0, 50000)}` },
            { type: 'image_url' as const, image_url: { url: `data:image/png;base64,${screenshotBase64}` } }
          ]
        : `Page URL: ${pageUrl}\n\nHTML content:\n${html.slice(0, 100000)}`
    }
  ];

  const response = await openai.chat.completions.create({
    model: 'gpt-4o',
    messages,
    response_format: { type: 'json_object' },
    max_tokens: 4000,
  });

  const content = response.choices[0].message.content;
  if (!content) {
    return { jobs: [], hasMorePages: false, nextPageUrl: null, subpageUrls: [] };
  }

  try {
    const result = JSON.parse(content);
    return {
      jobs: result.jobs || [],
      hasMorePages: result.hasMorePages || false,
      nextPageUrl: result.nextPageUrl || null,
      subpageUrls: result.subpageUrls || [],
    };
  } catch {
    console.error('Failed to parse OpenAI response:', content);
    return { jobs: [], hasMorePages: false, nextPageUrl: null, subpageUrls: [] };
  }
}
