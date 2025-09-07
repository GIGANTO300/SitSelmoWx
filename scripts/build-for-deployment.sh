#!/bin/bash

# Complete build process for deployment
# This script runs the full build and fixes the output structure

echo "🚀 Starting deployment build..."

# Run the standard build process
npm run build

# Fix the output structure for deployment
if [ -d "dist/public" ]; then
    echo "📁 Moving frontend files from dist/public/ to dist/"
    
    # Move all files from dist/public/ to dist/
    mv dist/public/* dist/ 2>/dev/null || true
    
    # Remove the now empty public directory
    rmdir dist/public 2>/dev/null || true
    
    echo "✅ Build output structure fixed for deployment"
    echo "📋 Final structure:"
    ls -la dist/
else
    echo "✅ Build output is already in the correct structure"
fi

echo "🎉 Deployment build complete!"