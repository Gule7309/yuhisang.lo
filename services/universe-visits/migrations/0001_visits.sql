CREATE TABLE IF NOT EXISTS planet_totals (
  planet TEXT PRIMARY KEY NOT NULL,
  total INTEGER NOT NULL DEFAULT 0 CHECK(total >= 0)
);
CREATE TABLE IF NOT EXISTS visits_daily (
  day TEXT NOT NULL,
  planet TEXT NOT NULL,
  visitor_hash TEXT NOT NULL,
  PRIMARY KEY(day, planet, visitor_hash)
) WITHOUT ROWID;
CREATE TRIGGER IF NOT EXISTS count_new_planet_visit
AFTER INSERT ON visits_daily
BEGIN
  INSERT INTO planet_totals(planet, total) VALUES (NEW.planet, 1)
  ON CONFLICT(planet) DO UPDATE SET total = total + 1;
END;
