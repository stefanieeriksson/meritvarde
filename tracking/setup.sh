#!/bin/bash
# tracking/setup.sh: sets up the endpoint in Google Cloud: a dataset and a table in BigQuery, two secrets, an account that can only write to that table, and the
# program on Cloud Run in Belgium. Run it in Cloud Shell. Running it again updates the program and keeps the data. See tracking/README.md.
set -euo pipefail
PROJECT=${PROJECT:-tallai-1}; REGION=europe-west1; NAME=meritvarde-tracking; TABLE=meritvarde.events; ACCOUNT="$NAME@$PROJECT.iam.gserviceaccount.com"
cd "$(dirname "$0")"; gcloud config set project "$PROJECT" --quiet
echo "1/5 Turning on the services"; gcloud services enable run.googleapis.com cloudbuild.googleapis.com artifactregistry.googleapis.com secretmanager.googleapis.com bigquery.googleapis.com
echo "2/5 The table"
bq show "$PROJECT:meritvarde" >/dev/null 2>&1 || bq --location=$REGION mk --dataset --description "Visitor statistics for meritvarde.nu" "$PROJECT:meritvarde"
bq show "$PROJECT:$TABLE" >/dev/null 2>&1 || bq mk --table --time_partitioning_field time --time_partitioning_type DAY --clustering_fields event,session "$PROJECT:$TABLE" schema.json
echo "3/5 The account"
gcloud iam service-accounts describe "$ACCOUNT" >/dev/null 2>&1 || { gcloud iam service-accounts create $NAME --display-name "Meritvarde tracking"; sleep 15; }
bq add-iam-policy-binding --member="serviceAccount:$ACCOUNT" --role=roles/bigquery.dataEditor "$PROJECT:$TABLE" >/dev/null
echo "4/5 The secrets"
gcloud secrets describe meritvarde-key >/dev/null 2>&1 || openssl rand -hex 32 | tr -d '\n' | gcloud secrets create meritvarde-key --replication-policy=user-managed --locations=$REGION --data-file=-
if ! gcloud secrets describe meritvarde-ga >/dev/null 2>&1; then
  read -rsp "Paste the API secret from Google Analytics and press Enter (it does not show): " GA; echo; [ -n "$GA" ] || { echo "No secret, stopping."; exit 1; }
  printf %s "$GA" | gcloud secrets create meritvarde-ga --replication-policy=user-managed --locations=$REGION --data-file=-; unset GA
fi
for s in meritvarde-key meritvarde-ga; do gcloud secrets add-iam-policy-binding $s --member="serviceAccount:$ACCOUNT" --role=roles/secretmanager.secretAccessor --quiet >/dev/null; done
GA_ID=${GA_ID:-}; [[ "$GA_ID" == G-* ]] || read -rp "The measurement ID from Google Analytics (G-...): " GA_ID
echo "5/5 The program (this takes a few minutes)"
gcloud run deploy $NAME --source . --region $REGION --service-account "$ACCOUNT" --allow-unauthenticated --max-instances 1 --concurrency 200 --memory 256Mi --cpu 1 \
  --set-env-vars "TABLE=$PROJECT.$TABLE,GA_ID=$GA_ID,GA_ID_PREVIEW=${GA_ID_PREVIEW:-$GA_ID}" --set-secrets "TRACK_KEY=meritvarde-key:latest,GA_SECRET=meritvarde-ga:latest" --quiet
echo; echo "Done. Send this address to Claude:"; gcloud run services describe $NAME --region $REGION --format 'value(status.url)'
