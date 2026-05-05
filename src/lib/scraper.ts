import { chromium, Browser, Page } from 'playwright';
import { extractJobsFromContent, ExtractedJob } from './openai';

const MAX_PAGES = 10;
const MAX_SUBPAGES = 20;
const PAGE_TIMEOUT = 30000;

export type ScrapeResult = {
  jobs: ExtractedJob[];
  pagesScraped: number;
  errors: string[];
};

async function delay(ms: number) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

async function getPageContent(page: Page): Promise<{ html: string; screenshot: string }> {
  await page.waitForLoadState('networkidle', { timeout: PAGE_TIMEOUT }).catch(() => {});
  await delay(2000);
  
  const html = await page.content();
  const screenshotBuffer = await page.screenshot({ fullPage: true });
  const screenshot = screenshotBuffer.toString('base64');
  
  return { html, screenshot };
}

function normalizeUrl(url: string, baseUrl: string): string {
  try {
    if (url.startsWith('http')) return url;
    if (url.startsWith('//')) return `https:${url}`;
    if (url.startsWith('/')) {
      const base = new URL(baseUrl);
      return `${base.protocol}//${base.host}${url}`;
    }
    return new URL(url, baseUrl).href;
  } catch {
    return url;
  }
}

function isSameDomain(url: string, baseUrl: string): boolean {
  try {
    const urlHost = new URL(url).host;
    const baseHost = new URL(baseUrl).host;
    return urlHost === baseHost || urlHost.endsWith('.' + baseHost) || baseHost.endsWith('.' + urlHost);
  } catch {
    return false;
  }
}

export async function scrapeCompanyCareers(careersUrl: string): Promise<ScrapeResult> {
  const allJobs: ExtractedJob[] = [];
  const visitedUrls = new Set<string>();
  const errors: string[] = [];
  let pagesScraped = 0;
  
  let browser: Browser | null = null;
  
  try {
    browser = await chromium.launch({
      headless: true,
      args: ['--no-sandbox', '--disable-setuid-sandbox'],
    });
    
    const context = await browser.newContext({
      userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
      viewport: { width: 1920, height: 1080 },
    });
    
    const page = await context.newPage();
    
    const urlsToVisit: string[] = [careersUrl];
    const subpagesToVisit: string[] = [];
    
    while (urlsToVisit.length > 0 && pagesScraped < MAX_PAGES) {
      const currentUrl = urlsToVisit.shift()!;
      
      if (visitedUrls.has(currentUrl)) continue;
      visitedUrls.add(currentUrl);
      
      try {
        console.log(`Scraping: ${currentUrl}`);
        await page.goto(currentUrl, { timeout: PAGE_TIMEOUT, waitUntil: 'domcontentloaded' });
        
        await handleDynamicContent(page);
        
        const { html, screenshot } = await getPageContent(page);
        pagesScraped++;
        
        const result = await extractJobsFromContent(html, currentUrl, screenshot);
        
        for (const job of result.jobs) {
          if (job.url) {
            job.url = normalizeUrl(job.url, currentUrl);
          }
          const isDuplicate = allJobs.some(
            existing => existing.title === job.title && existing.url === job.url
          );
          if (!isDuplicate) {
            allJobs.push(job);
          }
        }
        
        if (result.hasMorePages && result.nextPageUrl) {
          const nextUrl = normalizeUrl(result.nextPageUrl, currentUrl);
          if (!visitedUrls.has(nextUrl) && isSameDomain(nextUrl, careersUrl)) {
            urlsToVisit.push(nextUrl);
          }
        }
        
        for (const subpageUrl of result.subpageUrls) {
          const normalizedUrl = normalizeUrl(subpageUrl, currentUrl);
          if (!visitedUrls.has(normalizedUrl) && 
              isSameDomain(normalizedUrl, careersUrl) &&
              subpagesToVisit.length < MAX_SUBPAGES) {
            subpagesToVisit.push(normalizedUrl);
          }
        }
        
      } catch (error) {
        const errorMsg = error instanceof Error ? error.message : 'Unknown error';
        errors.push(`Error scraping ${currentUrl}: ${errorMsg}`);
        console.error(`Error scraping ${currentUrl}:`, error);
      }
    }
    
    for (const subpageUrl of subpagesToVisit) {
      if (pagesScraped >= MAX_PAGES + MAX_SUBPAGES) break;
      if (visitedUrls.has(subpageUrl)) continue;
      visitedUrls.add(subpageUrl);
      
      try {
        console.log(`Scraping subpage: ${subpageUrl}`);
        await page.goto(subpageUrl, { timeout: PAGE_TIMEOUT, waitUntil: 'domcontentloaded' });
        
        await handleDynamicContent(page);
        
        const { html, screenshot } = await getPageContent(page);
        pagesScraped++;
        
        const result = await extractJobsFromContent(html, subpageUrl, screenshot);
        
        for (const job of result.jobs) {
          if (job.url) {
            job.url = normalizeUrl(job.url, subpageUrl);
          }
          const isDuplicate = allJobs.some(
            existing => existing.title === job.title && existing.url === job.url
          );
          if (!isDuplicate) {
            allJobs.push(job);
          }
        }
        
      } catch (error) {
        const errorMsg = error instanceof Error ? error.message : 'Unknown error';
        errors.push(`Error scraping subpage ${subpageUrl}: ${errorMsg}`);
      }
    }
    
    await context.close();
    
  } catch (error) {
    const errorMsg = error instanceof Error ? error.message : 'Unknown error';
    errors.push(`Browser error: ${errorMsg}`);
  } finally {
    if (browser) {
      await browser.close();
    }
  }
  
  return {
    jobs: allJobs,
    pagesScraped,
    errors,
  };
}

async function handleDynamicContent(page: Page): Promise<void> {
  try {
    const loadMoreSelectors = [
      'button:has-text("Load More")',
      'button:has-text("Show More")',
      'button:has-text("View More")',
      'a:has-text("Load More")',
      '[data-testid="load-more"]',
      '.load-more',
      '.show-more',
    ];
    
    for (const selector of loadMoreSelectors) {
      let clicked = 0;
      while (clicked < 5) {
        const button = await page.$(selector);
        if (!button) break;
        
        const isVisible = await button.isVisible();
        if (!isVisible) break;
        
        await button.click();
        await delay(2000);
        clicked++;
      }
    }
    
    for (let i = 0; i < 3; i++) {
      await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
      await delay(1000);
    }
    
  } catch {
    // Ignore errors in dynamic content handling
  }
}
