import { slotBusy } from './logic';
import React, { useState, useEffect } from 'react';
import { Platform, Pressable, ScrollView, StatusBar, StyleSheet, Text, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { Feather } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import seed from './seed.json';

const key = 'sillon-gt:appointments:1';
const ink = '#142a32',
  gold = '#efc687',
  pale = '#f6f8f8',
  pine = '#186258';
const serif = Platform.select({ ios: 'Georgia', android: 'serif', default: 'Georgia,serif' });
const weekdays = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];
const months = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
const hours = [9, 10, 11, 12, 14, 15, 16, 17];
const clock = (h) => String(h).padStart(2, '0') + ':00';
const dateName = (d) => weekdays[d.getDay()] + ' ' + d.getDate() + ' de ' + months[d.getMonth()];
function week() {
  return Array.from({ length: 7 }, (_, i) => {
    const d = new Date();
    d.setDate(d.getDate() + 1 + i);
    d.setHours(0, 0, 0, 0);
    return +d;
  });
}
function Action({ label, onPress, icon, disabled = false }) {
  return (
    <Pressable
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={[s.cta, disabled && { opacity: 0.55 }]}
    >
      <Feather name={icon} color="white" size={19} />
      <Text style={s.whiteText}>{label}</Text>
    </Pressable>
  );
}

function Calendar() {
  const [list, setList] = useState(null);
  const [dates, setDates] = useState(week);
  const [day, setDay] = useState(dates[0]);
  const [hour, setHour] = useState(10);
  const [service, setService] = useState(0);
  const [editing, setEditing] = useState(null);
  const [confirm, setConfirm] = useState(null);
  const [agenda, setAgenda] = useState(false);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState(false);
  useEffect(() => {
    AsyncStorage.getItem(key)
      .then((raw) => setList(raw ? JSON.parse(raw) : []))
      .catch(() => {
        setError(true);
        setList([]);
      });
  }, []);
  if (!list) return null;
  const chosen = seed[service];
  const length = parseInt(chosen.detail, 10) || 30;
  const busy = (h) => slotBusy(h, length, list, editing, day);
  function store(next, message) {
    setList(next);
    AsyncStorage.setItem(key, JSON.stringify(next)).catch(() => setError(true));
    setAgenda(true);
    setEditing(null);
    setConfirm(null);
    setNotice(message);
  }
  function start(a) {
    const days = week();
    setDates(days);
    setDay(days.includes(a?.day) ? a.day : days[0]);
    setHour(a?.hour ?? 10);
    setService(a?.service ?? 0);
    setEditing(a?.id ?? null);
    setAgenda(false);
    setConfirm(null);
    setNotice('');
  }
  function book() {
    if (busy(hour)) return;
    const updated = [
      ...list.filter((a) => a.id !== editing),
      { id: editing ?? Date.now(), day, hour, service, length },
    ];
    store(
      updated.sort((a, b) => a.day - b.day || a.hour - b.hour),
      editing ? 'Horario actualizado' : 'Cita guardada en este dispositivo',
    );
  }
  return (
    <View style={s.wrap}>
      <View style={s.hero}>
        <View style={s.row}>
          <View style={s.brand}>
            <Feather name="scissors" color={gold} size={28} />
            <Text style={s.logo}>Sillón</Text>
          </View>
          <Pressable
            accessibilityRole="button"
            style={s.topLink}
            onPress={() => {
              if (agenda) start();
              else {
                setAgenda(true);
                setNotice('');
              }
            }}
          >
            <Feather name={agenda ? 'plus' : 'calendar'} size={16} color={gold} />
            <Text style={s.link}>{agenda ? 'Nueva cita' : 'Mis citas (' + list.length + ')'}</Text>
          </Pressable>
        </View>
        <Text style={s.subtitle}>Barbería Central / Zona 4 / Demo local</Text>
      </View>
      <ScrollView key={agenda ? 'agenda' : 'new'} contentContainerStyle={s.page}>
        {error && <Text style={s.danger}>No se pudo acceder al almacenamiento local.</Text>}
        {agenda ? (
          <>
            <Text style={s.title}>Mis citas</Text>
            {!!notice && <Text style={s.notice}>{notice}</Text>}
            {!list.length && (
              <>
                <Text style={s.detail}>Todavía no hay citas en tu agenda.</Text>
                <Action label="Elegir horario" icon="calendar" onPress={() => start()} />
              </>
            )}
            {list.map((a) => {
              const item = seed[a.service];
              return (
                <View key={a.id} style={s.ticket}>
                  <View style={s.row}>
                    <Text style={s.text}>{dateName(new Date(a.day))}</Text>
                    <Text style={s.time}>{clock(a.hour)}</Text>
                  </View>
                  <Text style={s.title}>{item.name}</Text>
                  <Text style={s.detail}>
                    {item.detail} · Q{item.price}
                  </Text>
                  {confirm === a.id ? (
                    <>
                      <Text style={s.danger}>¿Quitar esta cita de tu agenda?</Text>
                      <Action
                        label="Sí, cancelar cita"
                        icon="trash-2"
                        onPress={() =>
                          store(
                            list.filter((b) => b.id !== a.id),
                            'Cita cancelada',
                          )
                        }
                      />
                      <Pressable
                        accessibilityRole="button"
                        style={s.cancel}
                        onPress={() => setConfirm(null)}
                      >
                        <Text style={s.text}>Conservar cita</Text>
                      </Pressable>
                    </>
                  ) : (
                    <>
                      <Action label="Reprogramar" icon="clock" onPress={() => start(a)} />
                      <Pressable
                        accessibilityRole="button"
                        style={s.cancel}
                        onPress={() => setConfirm(a.id)}
                      >
                        <Text style={s.danger}>Cancelar cita</Text>
                      </Pressable>
                    </>
                  )}
                </View>
              );
            })}
          </>
        ) : (
          <>
            <View style={s.row}>
              <Text style={s.title}>{editing ? 'Reprogramar' : 'Elige el día'}</Text>
              <Text style={s.detail}>{dateName(new Date(day))}</Text>
            </View>
            <View style={s.grid}>
              {dates.map((t) => {
                const date = new Date(t);
                return (
                  <Pressable
                    key={t}
                    accessibilityRole="button"
                    accessibilityState={{ selected: day === t }}
                    onPress={() => setDay(t)}
                    style={[s.day, day === t && s.selected]}
                  >
                    <Text style={[s.week, day === t && { color: gold }]}>{weekdays[date.getDay()]}</Text>
                    <Text style={[s.number, day === t && { color: 'white' }]}>{date.getDate()}</Text>
                  </Pressable>
                );
              })}
            </View>
            <Text style={s.title}>Horarios</Text>
            <View style={[s.grid, { flexWrap: 'wrap' }]}>
              {hours.map((h) => {
                const unavailable = busy(h);
                return (
                  <Pressable
                    key={h}
                    accessibilityRole="button"
                    accessibilityLabel={clock(h)}
                    disabled={unavailable}
                    accessibilityState={{ selected: hour === h && !unavailable }}
                    onPress={() => setHour(h)}
                    style={[
                      s.slot,
                      h === hour && !unavailable && s.selected,
                      unavailable && { opacity: 0.4 },
                    ]}
                  >
                    <Text
                      style={[
                        s.text,
                        h === hour && !unavailable && { color: 'white' },
                        unavailable && { textDecorationLine: 'line-through' },
                      ]}
                    >
                      {clock(h)}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
            <Text style={s.title}>Servicios</Text>
            {seed.map((item, i) => (
              <Pressable
                key={i}
                accessibilityRole="radio"
                accessibilityState={{ checked: i === service }}
                accessibilityLabel={'Servicio ' + (i + 1)}
                accessibilityHint={item.name + ', ' + item.detail + ', ' + item.price + ' quetzales'}
                style={s.service}
                onPress={() => setService(i)}
              >
                <View style={[s.radio, i === service && { borderWidth: 6, borderColor: pine }]} />
                <View style={{ flex: 1 }}>
                  <Text style={s.text}>{item.name}</Text>
                  <Text style={s.detail}>{item.detail}</Text>
                </View>
                <Text style={s.text}>Q{item.price}</Text>
              </Pressable>
            ))}
          </>
        )}
      </ScrollView>
      {!agenda && (
        <View style={s.footer}>
          <View style={s.row}>
            <Text style={s.detail}>
              {busy(hour) ? 'Elige otro horario' : dateName(new Date(day)) + '  ·  ' + clock(hour)}
            </Text>
            <Text style={s.text}>Q{chosen.price}</Text>
          </View>
          <Action
            label={editing ? 'Guardar cambios' : 'Guardar cita'}
            icon="check"
            disabled={busy(hour)}
            onPress={book}
          />
        </View>
      )}
    </View>
  );
}
export default function App() {
  return (
    <SafeAreaProvider>
      <SafeAreaView style={{ flex: 1, backgroundColor: ink }} edges={['top', 'left', 'right']}>
        <StatusBar barStyle="light-content" />
        <SafeAreaView style={{ flex: 1, backgroundColor: pale }} edges={['bottom']}>
          <Calendar />
        </SafeAreaView>
      </SafeAreaView>
    </SafeAreaProvider>
  );
}
const s = StyleSheet.create({
  wrap: { flex: 1, width: '100%', alignSelf: 'center', maxWidth: 560 },
  hero: { backgroundColor: ink, paddingHorizontal: 20, paddingVertical: 18 },
  brand: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  logo: { fontFamily: serif, fontSize: 33, color: 'white', letterSpacing: -1 },
  subtitle: { color: '#c1d2d5', fontSize: 13, marginTop: 8 },
  topLink: { flexDirection: 'row', alignItems: 'center', gap: 7, minHeight: 44 },
  link: { fontSize: 15, color: gold, fontWeight: '600' },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  page: { paddingHorizontal: 20, paddingBottom: 28 },
  title: { fontSize: 24, color: ink, fontFamily: serif, marginTop: 19, marginBottom: 12 },
  grid: { flexDirection: 'row', gap: 6 },
  day: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 11,
    backgroundColor: '#e5ebeb',
    borderRadius: 9,
  },
  week: { color: '#4e6568', fontSize: 12 },
  number: { fontSize: 19, fontWeight: '600', marginTop: 5, color: ink },
  slot: {
    width: '23%',
    flexGrow: 1,
    paddingVertical: 12,
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: 8,
    borderColor: '#bccacb',
  },
  selected: { backgroundColor: ink, borderColor: ink },
  text: { fontSize: 16, fontWeight: '600', color: ink },
  detail: { fontSize: 14, color: '#53666a', marginTop: 3 },
  service: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 12,
    borderTopWidth: 1,
    borderColor: '#d9e0e0',
  },
  radio: { width: 20, height: 20, borderRadius: 10, borderWidth: 1.5, borderColor: '#9daaaa' },
  footer: {
    backgroundColor: 'white',
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderTopWidth: 1,
    borderColor: '#d9e0e0',
  },
  cta: {
    minHeight: 50,
    borderRadius: 10,
    backgroundColor: pine,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    marginTop: 12,
  },
  whiteText: { color: 'white', fontSize: 16, fontWeight: '700' },
  ticket: {
    padding: 18,
    paddingBottom: 5,
    backgroundColor: 'white',
    borderTopWidth: 4,
    borderColor: '#d1a05e',
    marginTop: 15,
  },
  time: { fontSize: 22, fontWeight: '700', color: pine },
  notice: { fontSize: 15, color: pine, fontWeight: '600' },
  cancel: { alignItems: 'center', justifyContent: 'center', minHeight: 50 },
  danger: { fontSize: 15, color: '#a23830', paddingTop: 6 },
});
