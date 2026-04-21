import Anthropic from '@anthropic-ai/sdk';

const anthropic = new Anthropic({
  apiKey: process.env.ANTHROPIC_API_KEY || '',
});

export async function extractJobData(emailArray: any[]) {
  if (!emailArray || emailArray.length === 0) return [];

  const prompt = `You are a job application email parser. For each email given, 
extract: company_name, job_role, application_status 
(one of: Applied/Interview/Rejected/Offer/Pending), 
email_date, and confidence_score (0-1). 
Return a JSON array only, no explanation.

Emails:
${JSON.stringify(emailArray, null, 2)}`;

  try {
    const response = await anthropic.messages.create({
      model: "claude-3-haiku-20240307",
      max_tokens: 4000,
      system: "You are a job application email parser. Return a JSON array only, no explanation. Output pure JSON without markdown blocks.",
      messages: [
        { role: "user", content: prompt }
      ]
    });

    const contentBlock = response.content[0];
    if (contentBlock.type !== 'text') {
       throw new Error('Expected text response');
    }
    
    const content = contentBlock.text;
    const jsonStr = content.replace(/```json/g, '').replace(/```/g, '').trim();
    return JSON.parse(jsonStr);
  } catch (error) {
    console.error("Error extracting job data:", error);
    return [];
  }
}
