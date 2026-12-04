class PlaceSearchUsage < ApplicationRecord
  MONTHLY_LIMIT = 4_500

  def self.reserve
    month = Time.current.in_time_zone("America/Los_Angeles").to_date.beginning_of_month
    usage = find_by(month: month) || create_or_find_by!(month: month)

    where(id: usage.id).where("request_count < ?", MONTHLY_LIMIT)
      .update_all("request_count = request_count + 1") == 1
  end
end
