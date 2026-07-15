FROM node:22-alpine

# Add bash and dependencies
RUN apk add --no-cache bash

# Create a non-root user and group
RUN addgroup -S appgroup && adduser -S appuser -G appgroup

# Create app directory and set permissions
WORKDIR /app
RUN chown appuser:appgroup /app

# Switch to non-root user
USER appuser

# Copy package files and install dependencies
COPY --chown=appuser:appgroup package.json ./
COPY --chown=appuser:appgroup shyftlabs-dsl-v*.tgz ./
COPY --chown=appuser:appgroup carter-dsl-v*.tgz ./
RUN chown -R appuser:appgroup /app

RUN rm -rf node_modules yarn.lock && yarn cache clean && yarn install --frozen-lockfile --non-interactive --silent

# Copy app source code
COPY --chown=appuser:appgroup . .

# Set environment variables via build args
ARG IS_SENTRY_ENABLED
ENV IS_SENTRY_ENABLED=$IS_SENTRY_ENABLED

ARG BUILD_TAG
ENV NEXT_PUBLIC_BUILD_TAG=$BUILD_TAG

ARG NEXT_PUBLIC_API_BASE_URL
ENV NEXT_PUBLIC_API_BASE_URL=$NEXT_PUBLIC_API_BASE_URL

ARG NEXT_PUBLIC_APP_BASE_URL
ENV NEXT_PUBLIC_APP_BASE_URL=$NEXT_PUBLIC_APP_BASE_URL

ARG NEXT_PUBLIC_BUCKET_URL
ENV NEXT_PUBLIC_BUCKET_URL=$NEXT_PUBLIC_BUCKET_URL

ARG NEXT_PUBLIC_AUTH_PROVIDER
ENV NEXT_PUBLIC_AUTH_PROVIDER=$NEXT_PUBLIC_AUTH_PROVIDER

ARG NEXT_PUBLIC_TRACKINGS_ENABLED
ENV NEXT_PUBLIC_TRACKINGS_ENABLED=$NEXT_PUBLIC_TRACKINGS_ENABLED

ARG NEXT_PUBLIC_CARTER_CLIENT_ID
ENV NEXT_PUBLIC_CARTER_CLIENT_ID=$NEXT_PUBLIC_CARTER_CLIENT_ID

ARG NEXT_PUBLIC_CARTER_TRACKER_URL
ENV NEXT_PUBLIC_CARTER_TRACKER_URL=$NEXT_PUBLIC_CARTER_TRACKER_URL

ARG NEXT_PUBLIC_APP_ENV
ENV NEXT_PUBLIC_APP_ENV=$NEXT_PUBLIC_APP_ENV

ARG NEXT_PUBLIC_BASE_PATH
ENV NEXT_PUBLIC_BASE_PATH=$NEXT_PUBLIC_BASE_PATH

ARG NEXT_PUBLIC_ALLOW_INSECURE
ENV NEXT_PUBLIC_ALLOW_INSECURE=$NEXT_PUBLIC_ALLOW_INSECURE

ARG NAVIOS_CHAT_BASE_URL
ENV NAVIOS_CHAT_BASE_URL=$NAVIOS_CHAT_BASE_URL

ARG NAVIOS_CHAT_AGENT_ID
ENV NAVIOS_CHAT_AGENT_ID=$NAVIOS_CHAT_AGENT_ID

ARG NEXT_PUBLIC_INSIGHT_COOKIELESS_ENABLED
ENV NEXT_PUBLIC_INSIGHT_COOKIELESS_ENABLED=$NEXT_PUBLIC_INSIGHT_COOKIELESS_ENABLED

# NAVIOS_* are server-only runtime envs. Do not pass them as build args.

# Debug environment values
RUN echo "Build tag: $NEXT_PUBLIC_BUILD_TAG"
RUN echo "API base URL: $NEXT_PUBLIC_API_BASE_URL"
RUN echo "App base URL: $NEXT_PUBLIC_APP_BASE_URL"
RUN echo "Bucket URL: $NEXT_PUBLIC_BUCKET_URL"
RUN echo "Auth provider: $NEXT_PUBLIC_AUTH_PROVIDER"
RUN echo "Trackings enabled: $NEXT_PUBLIC_TRACKINGS_ENABLED"
RUN echo "Carter analytics client ID: $NEXT_PUBLIC_CARTER_CLIENT_ID"
RUN echo "Carter analytics tracker URL: $NEXT_PUBLIC_CARTER_TRACKER_URL"
RUN echo "App env: $NEXT_PUBLIC_APP_ENV"
RUN echo "Base path: $NEXT_PUBLIC_BASE_PATH"
RUN echo "Allow insecure: $NEXT_PUBLIC_ALLOW_INSECURE"
RUN echo "Navios chat base URL: $NAVIOS_CHAT_BASE_URL"
RUN echo "Navios chat agent ID: $NAVIOS_CHAT_AGENT_ID"
RUN echo "Insight cookieless enabled: $NEXT_PUBLIC_INSIGHT_COOKIELESS_ENABLED"

# Build application
ENV NODE_OPTIONS="--max-old-space-size=4096"

RUN yarn build
# Entrypoint
CMD ["yarn", "start"]
