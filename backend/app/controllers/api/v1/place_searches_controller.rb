require "net/http"

module Api
  module V1
    class PlaceSearchesController < ApplicationController
      SEARCH_URL = URI("https://places.googleapis.com/v1/places:searchText")
      GOOGLE_FIELDS = "places.id,places.displayName,places.formattedAddress,places.location"

      def create
        query = params[:query]
        unless query.is_a?(String) && query.strip.present? && query.length <= 200
          return render json: { error: "invalid_query" }, status: :bad_request
        end

        key = ENV["GOOGLE_PLACES_API_KEY"]
        if key.blank?
          return render json: { error: "search_unavailable" }, status: :service_unavailable
        end

        unless PlaceSearchUsage.reserve
          return render json: { error: "monthly_limit_reached" }, status: :too_many_requests
        end

        response = search_google(query.strip, key)
        unless response.is_a?(Net::HTTPSuccess)
          Rails.logger.warn("Places Text Search failed with HTTP #{response.code}")
          return render json: { error: "search_failed" }, status: :bad_gateway
        end

        places = JSON.parse(response.body).fetch("places", []).filter_map do |place|
          location = place["location"]
          next unless place["id"] && location

          {
            id: place["id"],
            displayName: place.dig("displayName", "text"),
            formattedAddress: place["formattedAddress"],
            location: { lat: location.fetch("latitude"), lng: location.fetch("longitude") }
          }
        end
        render json: { places: places }
      rescue Net::OpenTimeout, Net::ReadTimeout
        render json: { error: "search_timeout" }, status: :gateway_timeout
      rescue SocketError, SystemCallError, IOError, OpenSSL::SSL::SSLError, JSON::ParserError, KeyError
        render json: { error: "search_failed" }, status: :bad_gateway
      end

      private

      def search_google(query, key)
        request = Net::HTTP::Post.new(SEARCH_URL)
        request["Content-Type"] = "application/json"
        request["X-Goog-Api-Key"] = key
        request["X-Goog-FieldMask"] = GOOGLE_FIELDS
        request.body = {
          textQuery: query,
          languageCode: "ja",
          pageSize: 5,
          locationRestriction: {
            rectangle: {
              low: { latitude: 35.58, longitude: 139.50 },
              high: { latitude: 35.82, longitude: 139.95 }
            }
          }
        }.to_json

        Net::HTTP.start(SEARCH_URL.host, SEARCH_URL.port, use_ssl: true, open_timeout: 3, read_timeout: 5) do |http|
          http.request(request)
        end
      end
    end
  end
end
