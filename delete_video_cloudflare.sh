#!/bin/bash

API_TOKEN="b8FUKYg1P_kyGdUHO2a_G1Lsyq-Az24721ijNkhK"
ACCOUNT_ID="6b4c63392e4ac7d41ed7c119590f9023"

# Get list of all video UIDs
VIDEO_UIDS=$(curl -s -X GET "https://api.cloudflare.com/client/v4/accounts/$ACCOUNT_ID/stream" \
  -H "Authorization: Bearer $API_TOKEN" \
  -H "Content-Type: application/json" | jq -r '.result[].uid')

# Loop through and delete each video
for uid in $VIDEO_UIDS; do
  echo "Deleting video $uid..."
  curl -s -X DELETE "https://api.cloudflare.com/client/v4/accounts/$ACCOUNT_ID/stream/$uid" \
    -H "Authorization: Bearer $API_TOKEN" \
    -H "Content-Type: application/json"
done

echo "All videos deleted."
