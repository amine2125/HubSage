import { OpenAI } from 'openai';
import { NextResponse } from 'next/server';

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

export async function POST(req: Request) {
  try {
    const { userMessage, assistantMessage } = await req.json();

    if (!userMessage) {
      return NextResponse.json({ title: 'New Discussion' });
    }

    const response = await openai.chat.completions.create({
      model: 'gpt-4o',
      messages: [
        {
          role: 'system',
          content: 'You are a professional technical writer. Generate a concise, 3-5 word title for a technical discussion based on the provided exchange. Return ONLY the title, no quotes or punctuation.',
        },
        {
          role: 'user',
          content: `User: ${userMessage}\nAssistant: ${assistantMessage}`,
        },
      ],
    });

    const title = response.choices[0]?.message?.content?.trim() || 'New Discussion';
    return NextResponse.json({ title });
  } catch (error) {
    console.error('Failed to generate title:', error);
    return NextResponse.json({ title: 'New Discussion' }, { status: 500 });
  }
}
