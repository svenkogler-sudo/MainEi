-- Zuerst beide Benutzer unter Authentication > Users anlegen.
-- Dann die zwei Platzhalter durch eure tatsächlichen E-Mail-Adressen ersetzen.
-- Dieser Vorgang ist wiederholbar; er löscht keine existierenden Freigaben.
begin;
do $$
declare a text := 'DEINE_EMAIL_ERSETZEN'; b text := 'EMAIL_DEINER_FRAU_ERSETZEN';
begin
  if lower(a)=lower(b) or (select count(*) from auth.users where lower(email) in (lower(a),lower(b)))<>2 then
    raise exception 'Bitte zwei unterschiedliche existierende Benutzer-E-Mails eintragen.';
  end if;
  insert into mainei_private.members(user_id) select id from auth.users where lower(email) in (lower(a),lower(b)) on conflict do nothing;
end $$;
commit;
