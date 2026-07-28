import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
} from "react-native";
import {
  getLastSyncTime,
  formatSyncTime,
  syncData,
} from "../api/syncService";

export function SyncIndicator({ onSyncComplete, theme }) {
  var c = theme ? theme.colors : {
    card: "#fff",
    border: "#E1E4EB",
    text: "#1F2A44",
    textSecondary: "#5B6472",
    success: "#1E8A4C",
    primary: "#1F2A44",
  };

  var syncing_state = useState(false);
  var syncing = syncing_state[0];
  var setSyncing = syncing_state[1];

  var lastSync_state = useState(null);
  var lastSync = lastSync_state[0];
  var setLastSync = lastSync_state[1];

  var timeText_state = useState("Nunca");
  var timeText = timeText_state[0];
  var setTimeText = timeText_state[1];

  var online_state = useState(true);
  var online = online_state[0];
  var setOnline = online_state[1];

  useEffect(function() {
    getLastSyncTime().then(function(time) {
      setLastSync(time);
      setTimeText(formatSyncTime(time));
    });

    var interval = setInterval(function() {
      getLastSyncTime().then(function(time) {
        setLastSync(time);
        setTimeText(formatSyncTime(time));
      });
    }, 30000);

    return function() { clearInterval(interval); };
  }, []);

  var handleSync = async function() {
    setSyncing(true);
    try {
      var data = await syncData();
      setLastSync(data.syncTime);
      setTimeText(formatSyncTime(data.syncTime));
      setOnline(true);
      if (onSyncComplete) onSyncComplete(data);
    } catch (e) {
      setOnline(false);
    } finally {
      setSyncing(false);
    }
  };

  return (
    <TouchableOpacity
      style={[
        styles.container,
        { backgroundColor: c.card, borderColor: c.border },
      ]}
      onPress={handleSync}
      disabled={syncing}
      activeOpacity={0.7}
    >
      <View style={styles.leftSide}>
        <View
          style={[
            styles.statusDot,
            { backgroundColor: online ? c.success : c.error },
          ]}
        />
        <View>
          <Text style={[styles.statusText, { color: c.text }]}>
            {syncing ? "Sincronizando..." : online ? "Conectado" : "Sin conexion"}
          </Text>
          <Text style={[styles.timeText, { color: c.textSecondary }]}>
            {syncing ? "Actualizando datos..." : "Ultima sync: " + timeText}
          </Text>
        </View>
      </View>
      {syncing ? (
        <ActivityIndicator size="small" color={c.primary} />
      ) : (
        <Text style={[styles.syncIcon, { color: c.primary }]}>🔄</Text>
      )}
    </TouchableOpacity>
  );
}

var styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    borderRadius: 12,
    padding: 12,
    marginBottom: 16,
    borderWidth: 1,
  },
  leftSide: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  statusDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  statusText: {
    fontSize: 13,
    fontWeight: "700",
  },
  timeText: {
    fontSize: 11,
    marginTop: 2,
  },
  syncIcon: {
    fontSize: 18,
  },
});
