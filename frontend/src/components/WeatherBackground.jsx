
import { useEffect, useMemo, useState } from "react";

function getTimeOfDay(date) {
  const hour = date.getHours();

  if (hour >= 4 && hour < 7) return "dawn";
  if (hour >= 7 && hour < 11) return "morning";
  if (hour >= 11 && hour < 16) return "afternoon";
  if (hour >= 16 && hour < 19) return "dusk";

  return "night";
}

function getWeatherType(code, temperature) {
  if ([95, 96, 99].includes(code)) return "storm";

  if (
    [
      51, 53, 55, 56, 57,
      61, 63, 65, 66, 67,
      80, 81, 82,
    ].includes(code)
  ) {
    return "rain";
  }

  if ([3, 45, 48].includes(code)) return "cloudy";

  if ([71, 73, 75, 77, 85, 86].includes(code)) {
    return "snow";
  }

  if (temperature >= 40 && [0, 1, 2].includes(code)) {
    return "drought";
  }

  return "clear";
}

export default function WeatherBackground({
  weatherCode,
  time,
  isDay,
  temperature,
}) {
  const [localTime, setLocalTime] = useState(() => new Date());

  useEffect(() => {
    const timer = setInterval(() => {
      setLocalTime(new Date());
    }, 60000);

    return () => clearInterval(timer);
  }, []);

  const background = useMemo(() => {
    const parsedTime = time ? new Date(time) : null;

    const date =
      parsedTime && !Number.isNaN(parsedTime.getTime())
        ? parsedTime
        : localTime;

    const period = getTimeOfDay(date);

    const day =
      isDay === 1 ||
      isDay === "1" ||
      isDay === true
        ? true
        : isDay === 0 ||
          isDay === "0" ||
          isDay === false
          ? false
          : period !== "night";

    const code =
      weatherCode !== undefined &&
      weatherCode !== null &&
      Number.isFinite(Number(weatherCode))
        ? Number(weatherCode)
        : 0;

    const temp = Number.isFinite(Number(temperature))
      ? Number(temperature)
      : 0;

    const type = getWeatherType(code, temp);

    return {
      type,
      day,
      period,
    };
  }, [weatherCode, time, isDay, temperature, localTime]);

  return (
    <div
      className={`weather-background weather-scene weather-scene-${background.type} ${
        background.day ? "weather-day" : "weather-night"
      } weather-period-${background.period}`}
      aria-hidden="true"
    >
      {/* Base atmospheric background */}
      <div className="weather-atmosphere-base" />

      {/* Ambient lighting */}
      <div className="weather-ambient weather-ambient-one" />
      <div className="weather-ambient weather-ambient-two" />

      {/* Clear weather */}
      {background.type === "clear" && (
        <>
          <div className="weather-sun-glow" />
          <div className="weather-sun-rays" />

          <div className="weather-cloud-layer weather-cloud-layer-one" />
          <div className="weather-cloud-layer weather-cloud-layer-two" />

          <div className="weather-atmosphere atmosphere-clear" />
        </>
      )}

      {/* Cloudy weather */}
      {background.type === "cloudy" && (
        <>
          <div className="weather-cloud-layer weather-cloud-layer-one" />
          <div className="weather-cloud-layer weather-cloud-layer-two" />
          <div className="weather-cloud-layer weather-cloud-layer-three" />

          <div className="weather-atmosphere atmosphere-cloudy" />
        </>
      )}

      {/* Rain */}
      {background.type === "rain" && (
        <>
          <div className="weather-cloud-layer weather-cloud-layer-one" />
          <div className="weather-cloud-layer weather-cloud-layer-two" />

          <div className="weather-rain weather-rain-light">
            {Array.from({ length: 55 }, (_, index) => (
              <span
                key={index}
                style={{
                  left: `${(index * 37) % 100}%`,
                  animationDelay: `${-(index % 12) * 0.22}s`,
                  animationDuration: `${0.65 + (index % 5) * 0.12}s`,
                }}
              />
            ))}
          </div>

          <div className="weather-rain weather-rain-heavy">
            {Array.from({ length: 35 }, (_, index) => (
              <span
                key={index}
                style={{
                  left: `${(index * 29) % 100}%`,
                  animationDelay: `${-(index % 9) * 0.3}s`,
                  animationDuration: `${0.45 + (index % 4) * 0.1}s`,
                }}
              />
            ))}
          </div>

          <div className="weather-atmosphere atmosphere-rain" />
        </>
      )}

      {/* Thunderstorm */}
      {background.type === "storm" && (
        <>
          <div className="weather-storm-cloud" />
          <div className="weather-lightning" />

          <div className="weather-rain weather-rain-storm">
            {Array.from({ length: 100 }, (_, index) => (
              <span
                key={index}
                style={{
                  left: `${(index * 29) % 100}%`,
                  animationDelay: `${-(index % 10) * 0.2}s`,
                  animationDuration: `${0.4 + (index % 4) * 0.08}s`,
                }}
              />
            ))}
          </div>

          <div className="weather-atmosphere atmosphere-storm" />
        </>
      )}

      {/* Extreme heat visual effect */}
      {background.type === "drought" && (
        <>
          <div className="weather-heat-glow" />
          <div className="weather-heat-wave weather-heat-wave-one" />
          <div className="weather-heat-wave weather-heat-wave-two" />

          <div className="weather-atmosphere atmosphere-drought" />
        </>
      )}

      {/* Snow */}
      {background.type === "snow" && (
        <>
          <div className="weather-cloud-layer weather-cloud-layer-one" />

          <div className="weather-snow">
            {Array.from({ length: 55 }, (_, index) => (
              <span
                key={index}
                style={{
                  left: `${(index * 31) % 100}%`,
                  animationDelay: `${-(index % 12) * 0.5}s`,
                  animationDuration: `${5 + (index % 6)}s`,
                }}
              />
            ))}
          </div>

          <div className="weather-atmosphere atmosphere-snow" />
        </>
      )}

      {/* Depth and contrast */}
      <div className="weather-vignette" />
    </div>
  );
}
