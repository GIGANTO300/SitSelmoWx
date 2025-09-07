#!/bin/bash

# Fix deployment build output structure
# Move files from dist/public/* to dist/ to match deployment expectations

if [ -d "dist/public" ]; then
    echo "Moving frontend files from dist/public/ to dist/"
    
    # Move all files from dist/public/ to dist/
    mv dist/public/* dist/ 2>/dev/null || true
    
    # Remove the now empty public directory
    rmdir dist/public 2>/dev/null || true
    
    echo "✅ Build output structure fixed for deployment"
else
    echo "⚠️  dist/public directory not found - build may have failed"
fi