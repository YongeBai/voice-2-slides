import { google } from 'googleapis';
import { Slide } from '@shared/schema';

// Get the correct domain for Replit
const getRedirectUri = () => {
  if (process.env.REPLIT_DEV_DOMAIN) {
    return `${process.env.REPLIT_DEV_DOMAIN}/auth/google/callback`;
  }
  // Fallback for local development
  return 'http://localhost:5000/auth/google/callback';
};

const oauth2Client = new google.auth.OAuth2(
  process.env.GOOGLE_CLIENT_ID,
  process.env.GOOGLE_CLIENT_SECRET,
  getRedirectUri()
);

export function getAuthUrl() {
  return oauth2Client.generateAuthUrl({
    access_type: 'offline',
    scope: [
      'https://www.googleapis.com/auth/presentations',
      'https://www.googleapis.com/auth/drive.file'
    ],
  });
}

export async function exchangeCodeForTokens(code: string) {
  const { tokens } = await oauth2Client.getToken(code);
  return tokens;
}

export async function createGoogleSlidesPresentation(
  accessToken: string,
  title: string,
  slides: Slide[]
): Promise<string> {
  oauth2Client.setCredentials({ access_token: accessToken });
  
  const slidesService = google.slides({ version: 'v1', auth: oauth2Client });
  
  try {
    // Create a new presentation
    const createResponse = await slidesService.presentations.create({
      requestBody: {
        title: title,
      },
    });
    
    const presentationId = createResponse.data.presentationId!;
    
    // Get the existing slide ID (first slide)
    const presentation = await slidesService.presentations.get({
      presentationId: presentationId,
    });
    
    if (!presentation.data.slides || presentation.data.slides.length === 0) {
      throw new Error('No slides found in created presentation');
    }
    
    const firstSlide = presentation.data.slides[0];
    const firstSlideId = firstSlide.objectId!;
    
    // Prepare batch update requests
    const requests: any[] = [];
    
    // Update the first slide with our content
    if (slides.length > 0) {
      const slide = slides[0];
      
      // Get the text elements from the first slide
      const pageElements = firstSlide.pageElements || [];
      let titleElementId = '';
      let bodyElementId = '';
      
      for (const element of pageElements) {
        if (element.shape?.placeholder?.type === 'CENTERED_TITLE' || 
            element.shape?.placeholder?.type === 'TITLE') {
          titleElementId = element.objectId!;
        } else if (element.shape?.placeholder?.type === 'BODY' || 
                   element.shape?.placeholder?.type === 'SUBTITLE') {
          bodyElementId = element.objectId!;
        }
      }
      
      // Update title
      if (titleElementId) {
        requests.push({
          deleteText: {
            objectId: titleElementId,
            textRange: { type: 'ALL' },
          },
        });
        requests.push({
          insertText: {
            objectId: titleElementId,
            text: slide.title,
          },
        });
      }
      
      // Update body
      if (bodyElementId) {
        requests.push({
          deleteText: {
            objectId: bodyElementId,
            textRange: { type: 'ALL' },
          },
        });
        requests.push({
          insertText: {
            objectId: bodyElementId,
            text: slide.bullets.map(bullet => `• ${bullet}`).join('\\n'),
          },
        });
      }
    }
    
    // Create additional slides
    for (let i = 1; i < slides.length; i++) {
      const slide = slides[i];
      const slideId = `slide_${i}`;
      
      requests.push({
        createSlide: {
          objectId: slideId,
          slideLayoutReference: {
            predefinedLayout: 'TITLE_AND_BODY',
          },
        },
      });
    }
    
    // Execute batch update if we have requests
    if (requests.length > 0) {
      await slidesService.presentations.batchUpdate({
        presentationId: presentationId,
        requestBody: {
          requests: requests,
        },
      });
    }
    
    // Now update the additional slides we created
    for (let i = 1; i < slides.length; i++) {
      const slide = slides[i];
      const slideId = `slide_${i}`;
      
      // Get the updated presentation to find the new slide elements
      const updatedPresentation = await slidesService.presentations.get({
        presentationId: presentationId,
      });
      
      const newSlide = updatedPresentation.data.slides?.find(s => s.objectId === slideId);
      if (newSlide && newSlide.pageElements) {
        const elements = newSlide.pageElements;
        let titleId = '';
        let bodyId = '';
        
        for (const element of elements) {
          if (element.shape?.placeholder?.type === 'CENTERED_TITLE' || 
              element.shape?.placeholder?.type === 'TITLE') {
            titleId = element.objectId!;
          } else if (element.shape?.placeholder?.type === 'BODY' || 
                     element.shape?.placeholder?.type === 'SUBTITLE') {
            bodyId = element.objectId!;
          }
        }
        
        const slideRequests: any[] = [];
        
        if (titleId) {
          slideRequests.push({
            insertText: {
              objectId: titleId,
              text: slide.title,
            },
          });
        }
        
        if (bodyId) {
          slideRequests.push({
            insertText: {
              objectId: bodyId,
              text: slide.bullets.map(bullet => `• ${bullet}`).join('\\n'),
            },
          });
        }
        
        if (slideRequests.length > 0) {
          await slidesService.presentations.batchUpdate({
            presentationId: presentationId,
            requestBody: {
              requests: slideRequests,
            },
          });
        }
      }
    }
    
    // Return the presentation URL
    return `https://docs.google.com/presentation/d/${presentationId}/edit`;
    
  } catch (error) {
    console.error('Error creating Google Slides presentation:', error);
    throw new Error(`Failed to create presentation: ${error instanceof Error ? error.message : 'Unknown error'}`);
  }
}