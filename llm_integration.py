"""
LLM Integration for Position Doctor
Connects to a local LLM (Ollama/LM Studio) running on localhost:1234
Generates narrative explanations for trading signals
"""

import requests
import logging
from typing import Optional

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

# Local LLM endpoint (LM Studio uses OpenAI-compatible API)
LOCAL_LLM_URL = "http://127.0.0.1:1234/v1/completions"
LOCAL_LLM_MODEL = "local-model"  # LM Studio uses generic model name

# Timeout for LLM requests (in seconds)
LLM_TIMEOUT = 60


def build_llm_prompt(rule_output: dict) -> str:
    """
    Build a structured prompt for the LLM based on rule engine output
    
    Args:
        rule_output: Dictionary from rule_engine.analyze_stock()
    
    Returns:
        Formatted prompt string for the LLM
    """
    d = rule_output
    ind = d["indicators"]
    api = d["api_data"]
    
    # Only passed rules (rules that triggered)
    triggered = [r for r in d["triggered_rules"] if r["passed"]]
    rules_text = "\n".join(
        f"- {r['rule_name']} ({r['confidence']}): {r['reasoning']}"
        for r in triggered
    )
    
    if not rules_text:
        rules_text = "No specific rules triggered - neutral market condition"
    
    prompt = f"""You are a stock market advisor explaining a position diagnosis to a retail trader.

STOCK: {d['symbol']}
DATE: {d['timestamp'][:10]}

PRICE ACTION:
- Current Price: ₹{ind['current_price']}
- Change Today: {api['change']} ({api['change_percent']})
- Previous Close: ₹{api['previous_close']}

TECHNICAL INDICATORS:
- MA5:  ₹{ind['ma5']}
- MA14: ₹{ind['ma14']}
- MA20: ₹{ind['ma20']}
- RSI:  {ind['rsi']} (Trend: {ind['trend']})
- Volume: {api['volume']:,} ({api['volume_ratio']}x average)

RULES TRIGGERED:
{rules_text}

DIAGNOSIS:
- Signal:     {d['final_signal']}
- Confidence: {d['confidence']}
- Health Score: {d['health_score']}/100

Write a position doctor report in exactly this structure:

**SITUATION**: What is happening with this stock right now?
**ACTION**: What should the trader do and why?
**RISK**: What is the key risk or level to watch?
**TOMORROW**: What should the trader expect or monitor next session?

Be direct. Use plain English. No jargon. Mention specific price levels."""
    
    return prompt.strip()


def call_local_llm(prompt: str) -> Optional[str]:
    """
    Call the local LLM endpoint with the given prompt
    Uses OpenAI-compatible API (LM Studio format)
    
    Args:
        prompt: The prompt to send to the LLM
    
    Returns:
        The LLM's response text, or None if the request fails
    """
    try:
        # LM Studio uses OpenAI-compatible /v1/completions endpoint
        payload = {
            "model": LOCAL_LLM_MODEL,
            "prompt": prompt,
            "temperature": 0.7,
            "top_p": 0.9,
            "max_tokens": 800,
            "stream": False
        }
        
        logger.info(f"Calling local LLM at {LOCAL_LLM_URL}")
        response = requests.post(
            LOCAL_LLM_URL,
            json=payload,
            timeout=LLM_TIMEOUT
        )
        
        if response.status_code == 200:
            data = response.json()
            # OpenAI-compatible API returns results in 'choices' array
            if "choices" in data and len(data["choices"]) > 0:
                result = data["choices"][0].get("text", "").strip()
                logger.info("LLM response received successfully")
                return result
            else:
                logger.error(f"Unexpected LLM response format: {data}")
                return None
        else:
            logger.error(f"LLM returned status {response.status_code}: {response.text}")
            return None
    
    except requests.exceptions.ConnectionError:
        logger.error(
            f"Could not connect to local LLM at {LOCAL_LLM_URL}. "
            "Make sure LM Studio is running and accessible at http://127.0.0.1:1234"
        )
        return None
    except requests.exceptions.Timeout:
        logger.error(f"LLM request timed out after {LLM_TIMEOUT} seconds")
        return None
    except Exception as e:
        logger.error(f"Error calling LLM: {str(e)}")
        return None


def generate_analysis_narrative(rule_output: dict) -> Optional[str]:
    """
    Generate narrative explanation for a trading signal
    
    Args:
        rule_output: Dictionary from rule_engine.analyze_stock()
    
    Returns:
        LLM-generated narrative, or None if LLM is unavailable
    """
    prompt = build_llm_prompt(rule_output)
    narrative = call_local_llm(prompt)
    return narrative
