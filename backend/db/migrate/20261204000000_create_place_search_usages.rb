class CreatePlaceSearchUsages < ActiveRecord::Migration[7.0]
  def change
    create_table :place_search_usages do |t|
      t.date :month, null: false
      t.integer :request_count, default: 0, null: false
      t.index :month, unique: true
    end
  end
end
