import { EffectCard } from "./ui/EffectCard";
import InputField from "./ui/InputField";
import { useRef, useEffect } from "react";

const accent = "#ff6b6b";

export default function EmoteOverlaySettings({ settings, updateSetting }) {
  let allAvailableEffects = useRef([]);

  useEffect(() => {
    fetch("/api/subeffecttypes")
      .then((res) => res.json())
      .then((data) => {
        allAvailableEffects.current = data;
      });
  }, []);

  const toggleAllEffects = () => {
    updateSetting("subEffectTypes", [...allAvailableEffects.current]);
  };

  const sectionStyle = {
    background: "rgba(255,255,255,0.04)",
    border: "1px solid rgba(255,255,255,0.08)",
    borderRadius: "8px",
    padding: "16px",
    marginBottom: "16px",
    position: "relative",
  };

  const labelStyle = {
    fontSize: "11px",
    letterSpacing: "1px",
    color: "rgba(255,255,255,0.7)",
    textTransform: "uppercase",
    marginBottom: "12px",
    display: "block",
    fontWeight: "500",
  };

  const actionButtonStyle = {
    padding: "8px 12px",
    fontSize: "11px",
    fontWeight: "500",
    color: "rgba(255,255,255,0.7)",
    background: "rgba(255,255,255,0.05)",
    border: "1px solid rgba(255,255,255,0.1)",
    borderRadius: "6px",
    cursor: "pointer",
    fontFamily: "inherit",
    transition: "all 0.15s",
  };

  const resetButtonStyle = {
    position: "absolute",
    top: "12px",
    right: "12px",
    padding: "6px 10px",
    fontSize: "10px",
    fontWeight: "500",
    color: "rgba(255,255,255,0.6)",
    background: "rgba(255,255,255,0.05)",
    border: "1px solid rgba(255,255,255,0.1)",
    borderRadius: "6px",
    cursor: "pointer",
    fontFamily: "inherit",
    transition: "all 0.15s",
  };

  const toggleButtonStyle = (enabled) => ({
    width: "48px",
    height: "24px",
    borderRadius: "12px",
    border: "none",
    background: enabled ? accent : "rgba(255,255,255,0.1)",
    cursor: "pointer",
    position: "relative",
    transition: "all 0.15s",
  });

  return (
    <div style={{ maxWidth: "600px" }}>
      {/* Account Settings */}
      <div style={sectionStyle}>
        <h3
          style={{
            fontSize: "13px",
            fontWeight: "600",
            marginBottom: "16px",
            color: "#fff",
            textTransform: "uppercase",
            letterSpacing: "1px",
          }}
        >
          Account
        </h3>

        <InputField
          label="Twitch Username"
          placeholder="Twitch Username"
          value={settings.twitchName}
          onChange={(e) => updateSetting("twitchName", e.target.value)}
        />

        <InputField
          placeholder="Emote set id"
          label="Emote set id"
          value={settings.emoteSetId}
          onChange={(e) => updateSetting("emoteSetId", e.target.value)}
        />
      </div>

      {/* General Settings */}
      <div style={sectionStyle}>
        <h3
          style={{
            fontSize: "13px",
            fontWeight: "600",
            marginBottom: "16px",
            color: "#fff",
            textTransform: "uppercase",
            letterSpacing: "1px",
          }}
        >
          General
        </h3>
        <button
          onClick={() => {
            const defaultSubEffects = {
              emoteLifetime: 5000,
              emoteScale: 1.0,
              emoteDelay: 150,
              emoteStaticMode: false,
              emoteFountainMode: false,
              fountainMinHeight: 70,
              fountainMaxHeight: 90,
              fountainGravity: 1500,
              enableBTTV: true,
              enableFFZ: true,
              includeTwitchChannelEmotes: true,
            };
            Object.entries(defaultSubEffects).forEach(([key, val]) =>
              updateSetting(key, val),
            );
          }}
          style={resetButtonStyle}
          onMouseEnter={(e) => {
            e.currentTarget.style.background = "rgba(255,255,255,0.08)";
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.background = "rgba(255,255,255,0.05)";
          }}
        >
          Reset
        </button>

        {/* Toggles */}
        {[
          ["Make emotes static", "emoteStaticMode"],
          ["Fountain mode (launch from bottom)", "emoteFountainMode"],
          ["Enable BTTV channel emotes", "enableBTTV"],
          ["Enable FFZ channel emotes", "enableFFZ"],
          ["Enable twitch channel emotes", "includeTwitchChannelEmotes"],
        ].map(([label, key]) => (
          <div
            key={key}
            style={{
              display: "flex",
              alignItems: "center",
              gap: "12px",
              marginBottom: "16px",
            }}
          >
            <label style={{ ...labelStyle, marginBottom: 0 }}>{label}</label>
            <button
              onClick={() => updateSetting(key, !settings[key])}
              style={toggleButtonStyle(settings[key])}
            >
              <div
                style={{
                  position: "absolute",
                  width: "20px",
                  height: "20px",
                  borderRadius: "50%",
                  background: "#fff",
                  top: "2px",
                  left: settings[key] ? "26px" : "2px",
                  transition: "left 0.15s",
                }}
              />
            </button>
          </div>
        ))}

        <InputField
          type="range"
          label="Emote Lifetime (ms)"
          min={500}
          max={20000}
          step={100}
          value={settings.emoteLifetime}
          onChange={(e) =>
            updateSetting("emoteLifetime", parseFloat(e.target.value))
          }
        />

        <InputField
          type="range"
          label="Emote Scale"
          min={0.1}
          max={2.0}
          step={0.1}
          value={settings.emoteScale}
          onChange={(e) =>
            updateSetting("emoteScale", parseFloat(e.target.value))
          }
        />

        <InputField
          type="range"
          label="Emote Delay (ms)"
          min={0}
          max={5000}
          step={10}
          value={settings.emoteDelay}
          onChange={(e) =>
            updateSetting("emoteDelay", parseFloat(e.target.value))
          }
        />

        {settings.emoteFountainMode && (
          <>
            <InputField
              type="range"
              label="Fountain Min Height (%)"
              min={10}
              max={100}
              step={1}
              value={settings.fountainMinHeight}
              onChange={(e) => {
                const v = parseFloat(e.target.value);
                updateSetting("fountainMinHeight", v);
                // keep min ≤ max
                if (v > settings.fountainMaxHeight)
                  updateSetting("fountainMaxHeight", v);
              }}
            />

            <InputField
              type="range"
              label="Fountain Max Height (%)"
              min={10}
              max={100}
              step={1}
              value={settings.fountainMaxHeight}
              onChange={(e) => {
                const v = parseFloat(e.target.value);
                updateSetting("fountainMaxHeight", v);
                if (v < settings.fountainMinHeight)
                  updateSetting("fountainMinHeight", v);
              }}
            />

            <InputField
              type="range"
              label="Fountain Gravity (px/s²)"
              min={300}
              max={5000}
              step={50}
              value={settings.fountainGravity}
              onChange={(e) =>
                updateSetting("fountainGravity", parseFloat(e.target.value))
              }
            />
          </>
        )}
      </div>

      {/* Global Controls */}
      <div style={{ ...sectionStyle, display: "flex", gap: "10px" }}>
        <button
          onClick={toggleAllEffects}
          style={actionButtonStyle}
          onMouseEnter={(e) => {
            e.currentTarget.style.background = "rgba(255,255,255,0.08)";
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.background = "rgba(255,255,255,0.05)";
          }}
        >
          Enable All Effects
        </button>

        <button
          onClick={() => {
            const defaultSubEffects = {
              subEffectBlackHoleChance: 5,
              subEffectBlackHoleDuration: 15,
              subEffectBlackHoleStrength: 5,
              subEffectGravityEventStrength: 1,
              subEffectGravityEventChance: 5,
              subEffectGravityEventDuration: 15,
              subOnlyMode: false,
              subEffectTypes: [],
            };
            Object.entries(defaultSubEffects).forEach(([key, val]) =>
              updateSetting(key, val),
            );
          }}
          style={actionButtonStyle}
          onMouseEnter={(e) => {
            e.currentTarget.style.background = "rgba(255,255,255,0.08)";
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.background = "rgba(255,255,255,0.05)";
          }}
        >
          Reset Effects
        </button>
      </div>

      {/* Sub Only Mode */}
      <div style={sectionStyle}>
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: "12px",
          }}
        >
          <label style={{ ...labelStyle, marginBottom: 0 }}>
            Sub only mode
          </label>
          <button
            onClick={() => updateSetting("subOnlyMode", !settings.subOnlyMode)}
            style={toggleButtonStyle(settings.subOnlyMode)}
          >
            <div
              style={{
                position: "absolute",
                width: "20px",
                height: "20px",
                borderRadius: "50%",
                background: "#fff",
                top: "2px",
                left: settings.subOnlyMode ? "26px" : "2px",
                transition: "left 0.15s",
              }}
            />
          </button>
        </div>
      </div>

      {/* Effects */}
      <EffectCard
        effectKey="magneticAttraction"
        label="Magnetic Attraction"
        enabled={settings.subEffectTypes.includes("magneticAttraction")}
        toggleEnabled={() =>
          updateSetting(
            "subEffectTypes",
            settings.subEffectTypes.includes("magneticAttraction")
              ? settings.subEffectTypes.filter(
                  (t) => t !== "magneticAttraction",
                )
              : [...settings.subEffectTypes, "magneticAttraction"],
          )
        }
        settings={settings}
        onChange={updateSetting}
        fields={[
          {
            key: "subEffectBlackHoleDuration",
            label: "Duration (s)",
            min: 1,
            max: 30,
            step: 1,
            parser: parseInt,
          },
          {
            key: "subEffectBlackHoleStrength",
            label: "Strength",
            min: 1,
            max: 50,
            step: 1,
            parser: parseInt,
          },
          {
            key: "subEffectBlackHoleChance",
            label: "Chance (%)",
            min: 1,
            max: 100,
            step: 1,
            parser: parseInt,
          },
        ]}
      />

      <EffectCard
        effectKey="gravityEvent"
        label="Gravity Event"
        enabled={settings.subEffectTypes.includes("gravityEvent")}
        toggleEnabled={() =>
          updateSetting(
            "subEffectTypes",
            settings.subEffectTypes.includes("gravityEvent")
              ? settings.subEffectTypes.filter((t) => t !== "gravityEvent")
              : [...settings.subEffectTypes, "gravityEvent"],
          )
        }
        settings={settings}
        onChange={updateSetting}
        fields={[
          {
            key: "subEffectGravityEventDuration",
            label: "Duration (s)",
            min: 1,
            max: 30,
            step: 1,
            parser: parseInt,
          },
          {
            key: "subEffectGravityEventStrength",
            label: "Gravity Strength",
            min: 0.1,
            max: 5,
            step: 0.1,
            parser: parseFloat,
          },
          {
            key: "subEffectGravityEventChance",
            label: "Chance (%)",
            min: 1,
            max: 100,
            step: 1,
            parser: parseInt,
          },
        ]}
      />
    </div>
  );
}