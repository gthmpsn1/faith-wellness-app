export type Sex = "male" | "female";

export type Profile = {
  id: string;
  household_id: string;
  display_name: string;
  photo_url: string;
  is_admin: boolean;
  goal_weight_lb: number | null;
  weekly_pace_lb: number | null;
  starting_weight_lb: number | null;
  height_in: number | null;
  age: number | null;
  sex: Sex | null;
  created_at: string;
  updated_at: string;
};

// Safe shape for the client — never send pin_hash to the browser.
export type PublicProfile = Omit<Profile, never>;
