-- Run once after enabling Supabase Cron, pg_net and configuring Vault secrets.
select cron.schedule('korus-practice-minute','* * * * *',$job$
  with config as (
    select (select decrypted_secret from vault.decrypted_secrets where name='practice_origin') as origin,
           (select decrypted_secret from vault.decrypted_secrets where name='practice_job_secret') as token
  )
  select net.http_post(url:=origin||'/api/practice',
    headers:=jsonb_build_object('Authorization','Bearer '||token,'Origin',origin,'Content-Type','application/json'),
    body:='{}'::jsonb,timeout_milliseconds:=45000)
  from config where origin is not null and token is not null;
$job$);
