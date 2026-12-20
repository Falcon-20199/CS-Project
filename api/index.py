"""
Vercel Serverless Function Entry Point for Flask API
This file is the entry point for Vercel's Python runtime.
"""
import sys
import os

# Add the project root to Python path so we can import app
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from app import app

# Vercel expects the Flask app to be available as `app` or `handler`
# For Python, we can export the app directly
# No additional wrapper needed - Vercel's Python runtime handles Flask apps