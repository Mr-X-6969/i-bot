import os
from google import genai
import json
from dotenv import load_dotenv
import openai

load_dotenv()

def extract_resume_context(resume_text: str) -> dict:
    """
    Takes raw resume text and uses Gemini (or Grok fallback) to extract structured context.
    """
    api_key = os.getenv("GEMINI_API_KEY")
    if not api_key:
        print("WARNING: GEMINI_API_KEY not found in environment. Using mock data.")
        return {
            "skills": ["JavaScript", "React", "Python"],
            "experience_level": "Mid",
            "potential_weaknesses": ["System Design", "Cloud Deployment"],
            "summary": "Mock extracted context (API key not found)."
        }
    
    prompt = f"""
    You are an expert technical recruiter analyzing a resume.
    Extract the following information from the resume text into a strict JSON format:
    - skills: list of technical skills
    - experience_level: Junior, Mid, Senior, or Lead
    - potential_weaknesses: list of 1-3 areas they might lack experience in based on their resume
    - summary: a 2 sentence summary of their background
    
    Resume Text:
    {resume_text}
    
    Return ONLY valid JSON.
    """
    
    try:
        client = genai.Client(api_key=api_key)
        response = client.models.generate_content(
            model='gemini-2.5-flash',
            contents=prompt
        )
        text_response = response.text
        
        # Clean up markdown JSON wrappers safely
        if "```json" in text_response:
            text_response = text_response.split("```json")[1].split("```")[0].strip()
        elif "```" in text_response:
            text_response = text_response.split("```")[1].split("```")[0].strip()
        else:
            text_response = text_response.strip()
            
        return json.loads(text_response)
    except Exception as e:
        print(f"[!] Error parsing with Gemini: {e}. Attempting Grok fallback.")
        grok_api_key = os.getenv("GROK_API_KEY")
        if not grok_api_key:
            print("[!] GROK_API_KEY not found. Falling back to mock data.")
            return {
                "skills": ["Error parsing skills"],
                "experience_level": "Unknown",
                "potential_weaknesses": [],
                "summary": f"Could not parse resume with LLM. Error: {str(e)}"
            }
        
        try:
            grok_client = openai.OpenAI(
                api_key=grok_api_key,
                base_url="https://api.xai.com/v1"
            )
            grok_response = grok_client.chat.completions.create(
                model="grok-beta",
                messages=[
                    {"role": "system", "content": "You are a helpful assistant. Return ONLY valid JSON."},
                    {"role": "user", "content": prompt}
                ],
                response_format={"type": "json_object"}
            )
            text_response = grok_response.choices[0].message.content
            return json.loads(text_response)
        except Exception as grok_e:
            print(f"[!] Error parsing with Grok: {grok_e}")
            return {
                "skills": ["Error parsing skills"],
                "experience_level": "Unknown",
                "potential_weaknesses": [],
                "summary": f"Could not parse resume with LLMs. Gemini Error: {str(e)}, Grok Error: {str(grok_e)}"
            }
