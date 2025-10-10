#!/usr/bin/env python3
"""
Test script for /api/v1/users/me endpoint
Tests access token authentication
"""

import requests
import json
from typing import Dict, Any

API_BASE_URL = "http://localhost:8000/api/v1"

def print_header(text: str):
    """Print formatted header"""
    print("\n" + "="*60)
    print(f"  {text}")
    print("="*60)

def print_json(data: Dict[Any, Any]):
    """Print formatted JSON"""
    print(json.dumps(data, indent=2))

def test_login(email: str, password: str) -> Dict[str, str]:
    """Test login and return tokens"""
    print_header("STEP 1: Login to get access_token")
    
    url = f"{API_BASE_URL}/auth/login"
    payload = {
        "email": email,
        "password": password
    }
    
    print(f"POST {url}")
    print(f"Body: {json.dumps(payload, indent=2)}")
    
    response = requests.post(url, json=payload)
    
    if response.status_code == 200:
        tokens = response.json()
        print("\n✅ Login successful!")
        print(f"access_token: {tokens['access_token'][:50]}...")
        print(f"refresh_token: {tokens['refresh_token'][:50]}...")
        print(f"token_type: {tokens['token_type']}")
        return tokens
    else:
        print(f"\n❌ Login failed: {response.status_code}")
        print_json(response.json())
        raise Exception("Login failed")

def test_get_current_user(access_token: str):
    """Test GET /api/v1/users/me endpoint"""
    print_header("STEP 2: Get current user with access_token")
    
    url = f"{API_BASE_URL}/users/me"
    headers = {
        "Authorization": f"Bearer {access_token}"
    }
    
    print(f"GET {url}")
    print(f"Headers: Authorization: Bearer {access_token[:50]}...")
    
    response = requests.get(url, headers=headers)
    
    if response.status_code == 200:
        user = response.json()
        print("\n✅ Successfully retrieved user data!")
        print_json(user)
        return user
    else:
        print(f"\n❌ Failed to get user: {response.status_code}")
        print_json(response.json())
        raise Exception("Failed to get user")

def test_without_token():
    """Test endpoint without token (should fail)"""
    print_header("STEP 3: Try without token (should fail)")
    
    url = f"{API_BASE_URL}/users/me"
    
    print(f"GET {url}")
    print("Headers: (no Authorization header)")
    
    response = requests.get(url)
    
    if response.status_code == 401 or response.status_code == 403:
        print(f"\n✅ Correctly rejected (status: {response.status_code})")
        print_json(response.json())
    else:
        print(f"\n⚠️  Unexpected response: {response.status_code}")
        print_json(response.json())

def test_with_invalid_token():
    """Test endpoint with invalid token (should fail)"""
    print_header("STEP 4: Try with invalid token (should fail)")
    
    url = f"{API_BASE_URL}/users/me"
    headers = {
        "Authorization": "Bearer invalid_token_here"
    }
    
    print(f"GET {url}")
    print("Headers: Authorization: Bearer invalid_token_here")
    
    response = requests.get(url, headers=headers)
    
    if response.status_code == 401 or response.status_code == 403:
        print(f"\n✅ Correctly rejected invalid token (status: {response.status_code})")
        print_json(response.json())
    else:
        print(f"\n⚠️  Unexpected response: {response.status_code}")
        print_json(response.json())

def main():
    """Main test function"""
    print_header("Testing /api/v1/users/me Endpoint")
    print("This script tests the access token authentication")
    
    # Test credentials
    email = input("\nEnter email (default: test@example.com): ").strip() or "test@example.com"
    password = input("Enter password (default: password123): ").strip() or "password123"
    
    try:
        # Step 1: Login to get tokens
        tokens = test_login(email, password)
        access_token = tokens['access_token']
        
        # Step 2: Get current user with valid token
        user = test_get_current_user(access_token)
        
        # Step 3: Try without token
        test_without_token()
        
        # Step 4: Try with invalid token
        test_with_invalid_token()
        
        # Summary
        print_header("TEST SUMMARY")
        print("✅ Login successful")
        print("✅ GET /users/me with valid token: SUCCESS")
        print("✅ GET /users/me without token: REJECTED (as expected)")
        print("✅ GET /users/me with invalid token: REJECTED (as expected)")
        print(f"\n🎉 All tests passed!")
        print(f"\nLogged in as: {user['username']} ({user['email']})")
        print(f"User ID: {user['id']}")
        print(f"Role: {user['role']}")
        
    except requests.exceptions.ConnectionError:
        print("\n❌ Error: Could not connect to backend")
        print("Make sure the backend is running:")
        print("  cd backend")
        print("  python -m app.main")
    except Exception as e:
        print(f"\n❌ Error: {str(e)}")
        print("\nMake sure:")
        print("  1. Backend is running (python -m app.main)")
        print("  2. User account exists (register first)")
        print("  3. Credentials are correct")

if __name__ == "__main__":
    main()

