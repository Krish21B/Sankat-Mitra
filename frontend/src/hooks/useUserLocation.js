import { useEffect, useState } from "react"

function useUserLocation(enabled = true) {
  const [location, setLocation] = useState(null)
  const [accuracy, setAccuracy] = useState(null)
  const [error, setError] = useState(null)

  useEffect(() => {
    if (!enabled) {
      return
    }

    if (!navigator.geolocation) {
      setError("Geolocation is not supported by this browser.")
      return
    }

    const watchId = navigator.geolocation.watchPosition(
      (position) => {
        setLocation({
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
        })

        setAccuracy(position.coords.accuracy)
        setError(null)
      },
      (locationError) => {
        setError(locationError.message)
      },
      {
        enableHighAccuracy: true,
        maximumAge: 5000,
        timeout: 10000,
      }
    )

    return () => {
      navigator.geolocation.clearWatch(watchId)
    }
  }, [enabled])

  return {
    location,
    accuracy,
    error,
  }
}

export default useUserLocation