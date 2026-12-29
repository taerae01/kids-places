#!/bin/sh
# 홈페이지(index.html)를 앱에 담는다. Xcode가 빌드할 때마다 실행한다.
set -e
cp "$SRCROOT/../index.html" "$TARGET_BUILD_DIR/$UNLOCALIZED_RESOURCES_FOLDER_PATH/index.html"
