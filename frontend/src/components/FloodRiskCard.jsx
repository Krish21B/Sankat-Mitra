import { useEffect, useState } from "react"

function getRiskClasses(riskLevel) {
  switch (riskLevel) {
    case "VERY LOW":
      return {
        badge: "bg-emerald-100 text-emerald-700",
        bar: "bg-emerald-500",
      }

    case "LOW":
      return {
        badge: "bg-green-100 text-green-700",
        bar: "bg-green-500",
      }

    case "MODERATE":
      return {
        badge: "bg-yellow-100 text-yellow-700",
        bar: "bg-yellow-500",
      }

    case "HIGH":
      return {
        badge: "bg-orange-100 text-orange-700",
        bar: "bg-orange-500",
      }

    case "CRITICAL":
      return {
        badge: "bg-red-100 text-red-700",
        bar: "bg-red-500",
      }

    default:
      return {
        badge: "bg-slate-100 text-slate-700",
        bar: "bg-slate-500",
      }
  }
}

function FloodRiskCard() {
  const [result, setResult] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState("")

  useEffect(() => {
    let cancelled = false

    async function predictFloodRisk() {
      try {
        setLoading(true)
        setError("")

        const requestResponse = await fetch(
          "/flood_test_request.json"
        )

        if (!requestResponse.ok) {
          throw new Error(
            "Unable to load the flood test request."
          )
        }

        const payload = await requestResponse.json()

        const predictionResponse = await fetch(
          "/api/flood/predict",
          {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
            },
            body: JSON.stringify(payload),
          }
        )

        const data = await predictionResponse.json()

        if (!predictionResponse.ok) {
          throw new Error(
            data?.detail?.message ||
              data?.detail ||
              "Flood prediction failed."
          )
        }

        if (!cancelled) {
          setResult(data)
        }
      } catch (err) {
        if (!cancelled) {
          setError(err.message || "Flood prediction failed.")
        }
      } finally {
        if (!cancelled) {
          setLoading(false)
        }
      }
    }

    predictFloodRisk()

    return () => {
      cancelled = true
    }
  }, [])

  const riskClasses = getRiskClasses(
    result?.risk_level
  )

  return (
    <div className="w-[320px] rounded-2xl border border-slate-200 bg-white/95 p-4 shadow-xl backdrop-blur-md">
      <div className="mb-3 flex items-center justify-between">
        <div>
          <p className="text-xs font-medium uppercase tracking-wider text-slate-500">
            Sankat-Mitra
          </p>

          <h2 className="text-lg font-bold text-slate-900">
            Flood Risk
          </h2>
        </div>

        <div className="rounded-full bg-blue-50 px-2.5 py-1 text-xs font-semibold text-blue-600">
          ML
        </div>
      </div>

      {loading && (
        <div className="py-6 text-center">
          <div className="mx-auto mb-3 h-7 w-7 animate-spin rounded-full border-2 border-slate-200 border-t-blue-600" />

          <p className="text-sm text-slate-600">
            Analysing flood risk...
          </p>
        </div>
      )}

      {!loading && error && (
        <div className="rounded-xl bg-red-50 p-3">
          <p className="text-sm font-semibold text-red-700">
            Prediction unavailable
          </p>

          <p className="mt-1 text-xs text-red-600">
            {error}
          </p>
        </div>
      )}

      {!loading && !error && result && (
        <>
          <div className="mb-4 rounded-xl bg-slate-50 p-3">
            <div className="flex items-center justify-between">
              <span className="text-sm text-slate-600">
                Risk level
              </span>

              <span
                className={`rounded-full px-3 py-1 text-xs font-bold ${riskClasses.badge}`}
              >
                {result.risk_level}
              </span>
            </div>
          </div>

          <div className="mb-4">
            <div className="mb-1 flex items-center justify-between">
              <span className="text-sm text-slate-600">
                Flood probability
              </span>

              <span className="text-sm font-bold text-slate-900">
                {(result.flood_probability * 100).toFixed(2)}%
              </span>
            </div>

            <div className="h-2 overflow-hidden rounded-full bg-slate-200">
              <div
                className={`h-full rounded-full ${riskClasses.bar}`}
                style={{
                  width: `${Math.min(
                    result.flood_probability * 100,
                    100
                  )}%`,
                }}
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div className="rounded-xl bg-slate-50 p-3">
              <p className="text-xs text-slate-500">
                Risk score
              </p>

              <p className="mt-1 text-xl font-bold text-slate-900">
                {result.risk_score.toFixed(2)}
              </p>
            </div>

            <div className="rounded-xl bg-slate-50 p-3">
              <p className="text-xs text-slate-500">
                Prediction
              </p>

              <p className="mt-1 text-xl font-bold text-slate-900">
                {result.prediction === 1
                  ? "Flood"
                  : "No Flood"}
              </p>
            </div>
          </div>

          <div className="mt-3 rounded-lg bg-amber-50 px-3 py-2">
            <p className="text-[11px] leading-4 text-amber-700">
              Demonstration prediction from Flood XGBoost
              Baseline v1. This is not an official disaster
              warning.
            </p>
          </div>
        </>
      )}
    </div>
  )
}

export default FloodRiskCard