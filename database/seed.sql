BEGIN;
-- Use como carga inicial. Em um banco já preenchido, os dados atuais são preservados.
DO $$
DECLARE
  profissionais integer[];
  servicos integer[];
  clientes integer[];
  amanha date := (now() AT TIME ZONE 'America/Recife')::date + 1;
  horario timestamptz;
BEGIN
  LOCK TABLE profissional, servico, cliente, profissional_servico, agendamento IN SHARE ROW EXCLUSIVE MODE;
  IF EXISTS (SELECT 1 FROM profissional) OR EXISTS (SELECT 1 FROM servico)
     OR EXISTS (SELECT 1 FROM cliente) OR EXISTS (SELECT 1 FROM agendamento) THEN
    RAISE NOTICE 'O banco já tem dados. Carga inicial ignorada.';
    RETURN;
  END IF;

  WITH novos AS (
    INSERT INTO profissional (nome, especialidade, telefone) VALUES
      ('Ana Ribeiro', 'Cabelo', '81900001001'),
      ('Bruno Lima', 'Barbearia', '81900001002'),
      ('Camila Santos', 'Unhas', '81900001003'),
      ('Diego Alves', 'Cabelo e barba', '81900001004')
    RETURNING id_profissional
  ) SELECT array_agg(id_profissional ORDER BY id_profissional) INTO profissionais FROM novos;

  WITH novos AS (
    INSERT INTO servico (nome, descricao, duracao_minutos, preco) VALUES
      ('Corte', 'Corte e finalização', 45, 55),
      ('Barba', 'Modelagem de barba', 30, 35),
      ('Escova', 'Secagem e escova', 45, 50),
      ('Hidratação', 'Tratamento capilar', 60, 90),
      ('Manicure', 'Limpeza e esmaltação', 45, 40),
      ('Pedicure', 'Cuidados com os pés e esmaltação', 45, 45)
    RETURNING id_servico
  ) SELECT array_agg(id_servico ORDER BY id_servico) INTO servicos FROM novos;

  INSERT INTO profissional_servico VALUES
    (profissionais[1], servicos[1]), (profissionais[1], servicos[3]), (profissionais[1], servicos[4]),
    (profissionais[2], servicos[1]), (profissionais[2], servicos[2]),
    (profissionais[3], servicos[5]), (profissionais[3], servicos[6]),
    (profissionais[4], servicos[1]), (profissionais[4], servicos[2]), (profissionais[4], servicos[3]);

  WITH novos AS (
    INSERT INTO cliente (nome, telefone, cidade, uf) VALUES
      ('Beatriz Monteiro', '81900002001', 'Recife', 'PE'),
      ('Eduardo Melo', '81900002002', 'Olinda', 'PE'),
      ('Fernanda Costa', '81900002003', 'Recife', 'PE'),
      ('Gustavo Rocha', '81900002004', 'Paulista', 'PE'),
      ('Helena Dias', '81900002005', 'Recife', 'PE')
    RETURNING id_cliente
  ) SELECT array_agg(id_cliente ORDER BY id_cliente) INTO clientes FROM novos;

  horario := (amanha + time '09:00') AT TIME ZONE 'America/Recife';
  INSERT INTO agendamento (id_cliente, id_profissional, id_servico, inicio, fim, status, observacao) VALUES
    (clientes[1], profissionais[1], servicos[1], horario, horario + interval '45 min', 'agendado', ''),
    (clientes[2], profissionais[2], servicos[2], horario + interval '1 hour', horario + interval '90 min', 'agendado', ''),
    (clientes[3], profissionais[3], servicos[5], horario + interval '1 day', horario + interval '1 day 45 min', 'agendado', ''),
    (clientes[4], profissionais[4], servicos[2], horario - interval '2 days', horario - interval '2 days' + interval '30 min', 'concluido', ''),
    (clientes[5], profissionais[1], servicos[3], horario + interval '1 day', horario + interval '1 day 45 min', 'cancelado', '');
END $$;
COMMIT;
