FROM elixir:1.19.5-alpine AS build
RUN apk add --no-cache build-base git nodejs npm
WORKDIR /app

# Le projet Mix est dans backend/age_online_api.
COPY age_online_api /app

RUN mix local.hex --force && mix local.rebar --force
RUN mix deps.get
RUN mix compile

EXPOSE 4000
CMD ["/bin/sh","-c","mix ecto.migrate && mix run priv/repo/seeds.exs && mix run --no-halt"]
