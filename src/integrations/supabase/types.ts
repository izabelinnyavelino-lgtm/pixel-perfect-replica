export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "17.1"
  }
  public: {
    Tables: {
      alertas: {
        Row: {
          automatico: boolean
          chave: string
          created_at: string
          descricao: string | null
          id: string
          loja_id: string | null
          prioridade: string
          regional_id: string | null
          resolvido_em: string | null
          resolvido_por: string | null
          responsavel: string
          status: string
          tipo: string
          titulo: string
        }
        ComputedFields: never
        Insert: {
          automatico?: boolean
          chave: string
          created_at?: string
          descricao?: string | null
          id?: string
          loja_id?: string | null
          prioridade?: string
          regional_id?: string | null
          resolvido_em?: string | null
          resolvido_por?: string | null
          responsavel?: string
          status?: string
          tipo: string
          titulo: string
        }
        Update: {
          automatico?: boolean
          chave?: string
          created_at?: string
          descricao?: string | null
          id?: string
          loja_id?: string | null
          prioridade?: string
          regional_id?: string | null
          resolvido_em?: string | null
          resolvido_por?: string | null
          responsavel?: string
          status?: string
          tipo?: string
          titulo?: string
        }
        Relationships: [
          {
            foreignKeyName: "alertas_loja_id_fkey"
            columns: ["loja_id"]
            isOneToOne: false
            referencedRelation: "lojas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "alertas_regional_id_fkey"
            columns: ["regional_id"]
            isOneToOne: false
            referencedRelation: "regionais"
            referencedColumns: ["id"]
          },
        ]
      }
      aprovacoes: {
        Row: {
          acao: string
          created_at: string
          etapa: string
          id: string
          justificativa: string | null
          movimentacao_id: string
          usuario_id: string
          usuario_nome: string | null
        }
        ComputedFields: never
        Insert: {
          acao: string
          created_at?: string
          etapa: string
          id?: string
          justificativa?: string | null
          movimentacao_id: string
          usuario_id: string
          usuario_nome?: string | null
        }
        Update: {
          acao?: string
          created_at?: string
          etapa?: string
          id?: string
          justificativa?: string | null
          movimentacao_id?: string
          usuario_id?: string
          usuario_nome?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "aprovacoes_movimentacao_id_fkey"
            columns: ["movimentacao_id"]
            isOneToOne: false
            referencedRelation: "movimentacoes"
            referencedColumns: ["id"]
          },
        ]
      }
      cargos: {
        Row: {
          ativo: boolean
          created_at: string
          id: string
          nome: string
          ordem: number
          volante: boolean
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          created_at?: string
          id?: string
          nome: string
          ordem?: number
          volante?: boolean
        }
        Update: {
          ativo?: boolean
          created_at?: string
          id?: string
          nome?: string
          ordem?: number
          volante?: boolean
        }
        Relationships: []
      }
      cenarios: {
        Row: {
          created_at: string
          criado_por: string
          descricao: string | null
          id: string
          itens: NonNullable<Json>
          nome: string
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          criado_por?: string
          descricao?: string | null
          id?: string
          itens?: NonNullable<Json>
          nome: string
          status?: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          criado_por?: string
          descricao?: string | null
          id?: string
          itens?: NonNullable<Json>
          nome?: string
          status?: string
          updated_at?: string
        }
        Relationships: []
      }
      colaboradores: {
        Row: {
          cargo_id: string | null
          created_at: string
          data_admissao: string | null
          data_desligamento: string | null
          demo: boolean
          departamento_id: string | null
          empresa_id: string | null
          gestor: string | null
          id: string
          loja_id: string | null
          matricula: string | null
          nome: string
          origem: string
          posicao_id: string | null
          regional_id: string | null
          situacao: string
          solides_id: string | null
          solides_raw: Json | null
          tipo_contrato: string | null
          updated_at: string
          volante: boolean
        }
        ComputedFields: never
        Insert: {
          cargo_id?: string | null
          created_at?: string
          data_admissao?: string | null
          data_desligamento?: string | null
          demo?: boolean
          departamento_id?: string | null
          empresa_id?: string | null
          gestor?: string | null
          id?: string
          loja_id?: string | null
          matricula?: string | null
          nome: string
          origem?: string
          posicao_id?: string | null
          regional_id?: string | null
          situacao?: string
          solides_id?: string | null
          solides_raw?: Json | null
          tipo_contrato?: string | null
          updated_at?: string
          volante?: boolean
        }
        Update: {
          cargo_id?: string | null
          created_at?: string
          data_admissao?: string | null
          data_desligamento?: string | null
          demo?: boolean
          departamento_id?: string | null
          empresa_id?: string | null
          gestor?: string | null
          id?: string
          loja_id?: string | null
          matricula?: string | null
          nome?: string
          origem?: string
          posicao_id?: string | null
          regional_id?: string | null
          situacao?: string
          solides_id?: string | null
          solides_raw?: Json | null
          tipo_contrato?: string | null
          updated_at?: string
          volante?: boolean
        }
        Relationships: [
          {
            foreignKeyName: "colaboradores_cargo_id_fkey"
            columns: ["cargo_id"]
            isOneToOne: false
            referencedRelation: "cargos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "colaboradores_departamento_id_fkey"
            columns: ["departamento_id"]
            isOneToOne: false
            referencedRelation: "departamentos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "colaboradores_empresa_id_fkey"
            columns: ["empresa_id"]
            isOneToOne: false
            referencedRelation: "empresas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "colaboradores_loja_id_fkey"
            columns: ["loja_id"]
            isOneToOne: false
            referencedRelation: "lojas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "colaboradores_posicao_id_fkey"
            columns: ["posicao_id"]
            isOneToOne: false
            referencedRelation: "posicoes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "colaboradores_regional_id_fkey"
            columns: ["regional_id"]
            isOneToOne: false
            referencedRelation: "regionais"
            referencedColumns: ["id"]
          },
        ]
      }
      config_fluxo: {
        Row: {
          diretoria_em_promocao: boolean
          diretoria_sempre: boolean
          id: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          diretoria_em_promocao?: boolean
          diretoria_sempre?: boolean
          id?: number
          updated_at?: string
        }
        Update: {
          diretoria_em_promocao?: boolean
          diretoria_sempre?: boolean
          id?: number
          updated_at?: string
        }
        Relationships: []
      }
      departamentos: {
        Row: {
          created_at: string
          id: string
          nome: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          nome: string
        }
        Update: {
          created_at?: string
          id?: string
          nome?: string
        }
        Relationships: []
      }
      empresas: {
        Row: {
          created_at: string
          id: string
          nome: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          nome: string
        }
        Update: {
          created_at?: string
          id?: string
          nome?: string
        }
        Relationships: []
      }
      hc_historico_diario: {
        Row: {
          cargo_id: string
          data: string
          demo: boolean
          hc_ativo: number
          hc_orcado: number
          id: string
          loja_id: string | null
          regional_id: string
        }
        ComputedFields: never
        Insert: {
          cargo_id: string
          data: string
          demo?: boolean
          hc_ativo?: number
          hc_orcado?: number
          id?: string
          loja_id?: string | null
          regional_id: string
        }
        Update: {
          cargo_id?: string
          data?: string
          demo?: boolean
          hc_ativo?: number
          hc_orcado?: number
          id?: string
          loja_id?: string | null
          regional_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "hc_historico_diario_cargo_id_fkey"
            columns: ["cargo_id"]
            isOneToOne: false
            referencedRelation: "cargos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "hc_historico_diario_loja_id_fkey"
            columns: ["loja_id"]
            isOneToOne: false
            referencedRelation: "lojas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "hc_historico_diario_regional_id_fkey"
            columns: ["regional_id"]
            isOneToOne: false
            referencedRelation: "regionais"
            referencedColumns: ["id"]
          },
        ]
      }
      integracao_config: {
        Row: {
          ativa: boolean
          id: number
          ultima_sincronizacao: string | null
          ultimo_status: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          ativa?: boolean
          id?: number
          ultima_sincronizacao?: string | null
          ultimo_status?: string | null
          updated_at?: string
        }
        Update: {
          ativa?: boolean
          id?: number
          ultima_sincronizacao?: string | null
          ultimo_status?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      logs_auditoria: {
        Row: {
          acao: string
          antes: Json | null
          created_at: string
          depois: Json | null
          id: number
          registro_id: string | null
          tabela: string
          usuario_id: string | null
        }
        ComputedFields: never
        Insert: {
          acao: string
          antes?: Json | null
          created_at?: string
          depois?: Json | null
          id?: never
          registro_id?: string | null
          tabela: string
          usuario_id?: string | null
        }
        Update: {
          acao?: string
          antes?: Json | null
          created_at?: string
          depois?: Json | null
          id?: never
          registro_id?: string | null
          tabela?: string
          usuario_id?: string | null
        }
        Relationships: []
      }
      logs_integracao: {
        Row: {
          atualizados: number
          divergencias: number
          finalizado_em: string | null
          id: string
          iniciado_em: string
          inseridos: number
          lidos: number
          mensagem: string | null
          origem: string
          status: string
          usuario_id: string | null
        }
        ComputedFields: never
        Insert: {
          atualizados?: number
          divergencias?: number
          finalizado_em?: string | null
          id?: string
          iniciado_em?: string
          inseridos?: number
          lidos?: number
          mensagem?: string | null
          origem?: string
          status?: string
          usuario_id?: string | null
        }
        Update: {
          atualizados?: number
          divergencias?: number
          finalizado_em?: string | null
          id?: string
          iniciado_em?: string
          inseridos?: number
          lidos?: number
          mensagem?: string | null
          origem?: string
          status?: string
          usuario_id?: string | null
        }
        Relationships: []
      }
      lojas: {
        Row: {
          ativa: boolean
          codigo: string | null
          created_at: string
          demo: boolean
          id: string
          nome: string
          regional_id: string
        }
        ComputedFields: never
        Insert: {
          ativa?: boolean
          codigo?: string | null
          created_at?: string
          demo?: boolean
          id?: string
          nome: string
          regional_id: string
        }
        Update: {
          ativa?: boolean
          codigo?: string | null
          created_at?: string
          demo?: boolean
          id?: string
          nome?: string
          regional_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "lojas_regional_id_fkey"
            columns: ["regional_id"]
            isOneToOne: false
            referencedRelation: "regionais"
            referencedColumns: ["id"]
          },
        ]
      }
      lotacoes: {
        Row: {
          colaborador_id: string
          created_at: string
          id: string
          loja_id: string
          tipo: string
        }
        ComputedFields: never
        Insert: {
          colaborador_id: string
          created_at?: string
          id?: string
          loja_id: string
          tipo?: string
        }
        Update: {
          colaborador_id?: string
          created_at?: string
          id?: string
          loja_id?: string
          tipo?: string
        }
        Relationships: [
          {
            foreignKeyName: "lotacoes_colaborador_id_fkey"
            columns: ["colaborador_id"]
            isOneToOne: false
            referencedRelation: "colaboradores"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lotacoes_loja_id_fkey"
            columns: ["loja_id"]
            isOneToOne: false
            referencedRelation: "lojas"
            referencedColumns: ["id"]
          },
        ]
      }
      mapeamentos_solides: {
        Row: {
          cargo_id: string | null
          created_at: string
          departamento_id: string | null
          id: string
          loja_id: string | null
          tipo: string
          valor_solides: string
        }
        ComputedFields: never
        Insert: {
          cargo_id?: string | null
          created_at?: string
          departamento_id?: string | null
          id?: string
          loja_id?: string | null
          tipo: string
          valor_solides: string
        }
        Update: {
          cargo_id?: string | null
          created_at?: string
          departamento_id?: string | null
          id?: string
          loja_id?: string | null
          tipo?: string
          valor_solides?: string
        }
        Relationships: [
          {
            foreignKeyName: "mapeamentos_solides_cargo_id_fkey"
            columns: ["cargo_id"]
            isOneToOne: false
            referencedRelation: "cargos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "mapeamentos_solides_departamento_id_fkey"
            columns: ["departamento_id"]
            isOneToOne: false
            referencedRelation: "departamentos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "mapeamentos_solides_loja_id_fkey"
            columns: ["loja_id"]
            isOneToOne: false
            referencedRelation: "lojas"
            referencedColumns: ["id"]
          },
        ]
      }
      movimentacoes: {
        Row: {
          cargo_destino_id: string | null
          cargo_origem_id: string | null
          cenario_id: string | null
          colaborador_id: string | null
          colaborador_substituido_id: string | null
          created_at: string
          data_prevista: string
          destino_posicao: string | null
          efetivada_em: string | null
          excede_orcamento: boolean
          id: string
          justificativa: string | null
          loja_destino_id: string | null
          loja_origem_id: string | null
          nome_candidato: string | null
          numero: string
          regional_destino_id: string | null
          regional_origem_id: string | null
          requer_diretoria: boolean
          sobreposicao_ate: string | null
          solicitante_id: string
          status: string
          tipo: string
          updated_at: string
          vaga_id: string | null
        }
        ComputedFields: never
        Insert: {
          cargo_destino_id?: string | null
          cargo_origem_id?: string | null
          cenario_id?: string | null
          colaborador_id?: string | null
          colaborador_substituido_id?: string | null
          created_at?: string
          data_prevista: string
          destino_posicao?: string | null
          efetivada_em?: string | null
          excede_orcamento?: boolean
          id?: string
          justificativa?: string | null
          loja_destino_id?: string | null
          loja_origem_id?: string | null
          nome_candidato?: string | null
          numero?: string
          regional_destino_id?: string | null
          regional_origem_id?: string | null
          requer_diretoria?: boolean
          sobreposicao_ate?: string | null
          solicitante_id: string
          status?: string
          tipo: string
          updated_at?: string
          vaga_id?: string | null
        }
        Update: {
          cargo_destino_id?: string | null
          cargo_origem_id?: string | null
          cenario_id?: string | null
          colaborador_id?: string | null
          colaborador_substituido_id?: string | null
          created_at?: string
          data_prevista?: string
          destino_posicao?: string | null
          efetivada_em?: string | null
          excede_orcamento?: boolean
          id?: string
          justificativa?: string | null
          loja_destino_id?: string | null
          loja_origem_id?: string | null
          nome_candidato?: string | null
          numero?: string
          regional_destino_id?: string | null
          regional_origem_id?: string | null
          requer_diretoria?: boolean
          sobreposicao_ate?: string | null
          solicitante_id?: string
          status?: string
          tipo?: string
          updated_at?: string
          vaga_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "movimentacoes_cargo_destino_id_fkey"
            columns: ["cargo_destino_id"]
            isOneToOne: false
            referencedRelation: "cargos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "movimentacoes_cargo_origem_id_fkey"
            columns: ["cargo_origem_id"]
            isOneToOne: false
            referencedRelation: "cargos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "movimentacoes_cenario_id_fkey"
            columns: ["cenario_id"]
            isOneToOne: false
            referencedRelation: "cenarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "movimentacoes_colaborador_id_fkey"
            columns: ["colaborador_id"]
            isOneToOne: false
            referencedRelation: "colaboradores"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "movimentacoes_colaborador_substituido_id_fkey"
            columns: ["colaborador_substituido_id"]
            isOneToOne: false
            referencedRelation: "colaboradores"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "movimentacoes_loja_destino_id_fkey"
            columns: ["loja_destino_id"]
            isOneToOne: false
            referencedRelation: "lojas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "movimentacoes_loja_origem_id_fkey"
            columns: ["loja_origem_id"]
            isOneToOne: false
            referencedRelation: "lojas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "movimentacoes_regional_destino_id_fkey"
            columns: ["regional_destino_id"]
            isOneToOne: false
            referencedRelation: "regionais"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "movimentacoes_regional_origem_id_fkey"
            columns: ["regional_origem_id"]
            isOneToOne: false
            referencedRelation: "regionais"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "movimentacoes_vaga_id_fkey"
            columns: ["vaga_id"]
            isOneToOne: false
            referencedRelation: "vagas"
            referencedColumns: ["id"]
          },
        ]
      }
      orcamento_versoes: {
        Row: {
          ano: number
          aprovado_em: string | null
          aprovado_por: string | null
          created_at: string
          criado_por: string | null
          demo: boolean
          id: string
          nome: string
          observacao: string | null
          status: string
          validado_em: string | null
          validado_por: string | null
          vigencia_fim: string | null
          vigencia_inicio: string
        }
        ComputedFields: never
        Insert: {
          ano: number
          aprovado_em?: string | null
          aprovado_por?: string | null
          created_at?: string
          criado_por?: string | null
          demo?: boolean
          id?: string
          nome: string
          observacao?: string | null
          status?: string
          validado_em?: string | null
          validado_por?: string | null
          vigencia_fim?: string | null
          vigencia_inicio: string
        }
        Update: {
          ano?: number
          aprovado_em?: string | null
          aprovado_por?: string | null
          created_at?: string
          criado_por?: string | null
          demo?: boolean
          id?: string
          nome?: string
          observacao?: string | null
          status?: string
          validado_em?: string | null
          validado_por?: string | null
          vigencia_fim?: string | null
          vigencia_inicio?: string
        }
        Relationships: []
      }
      posicoes: {
        Row: {
          cargo_id: string
          codigo: string
          created_at: string
          departamento_id: string | null
          id: string
          loja_id: string | null
          regional_id: string
          status: string
          updated_at: string
          versao_id: string
        }
        ComputedFields: never
        Insert: {
          cargo_id: string
          codigo?: string
          created_at?: string
          departamento_id?: string | null
          id?: string
          loja_id?: string | null
          regional_id: string
          status?: string
          updated_at?: string
          versao_id: string
        }
        Update: {
          cargo_id?: string
          codigo?: string
          created_at?: string
          departamento_id?: string | null
          id?: string
          loja_id?: string | null
          regional_id?: string
          status?: string
          updated_at?: string
          versao_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "posicoes_cargo_id_fkey"
            columns: ["cargo_id"]
            isOneToOne: false
            referencedRelation: "cargos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "posicoes_departamento_id_fkey"
            columns: ["departamento_id"]
            isOneToOne: false
            referencedRelation: "departamentos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "posicoes_loja_id_fkey"
            columns: ["loja_id"]
            isOneToOne: false
            referencedRelation: "lojas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "posicoes_regional_id_fkey"
            columns: ["regional_id"]
            isOneToOne: false
            referencedRelation: "regionais"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "posicoes_versao_id_fkey"
            columns: ["versao_id"]
            isOneToOne: false
            referencedRelation: "orcamento_versoes"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          created_at: string
          email: string
          id: string
          loja_id: string | null
          nome: string
          regional_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email?: string
          id: string
          loja_id?: string | null
          nome?: string
          regional_id?: string | null
        }
        Update: {
          created_at?: string
          email?: string
          id?: string
          loja_id?: string | null
          nome?: string
          regional_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "profiles_loja_id_fkey"
            columns: ["loja_id"]
            isOneToOne: false
            referencedRelation: "lojas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "profiles_regional_id_fkey"
            columns: ["regional_id"]
            isOneToOne: false
            referencedRelation: "regionais"
            referencedColumns: ["id"]
          },
        ]
      }
      regionais: {
        Row: {
          ativa: boolean
          coordenador: string | null
          created_at: string
          empresa_id: string | null
          estado: string
          id: string
          nome: string
        }
        ComputedFields: never
        Insert: {
          ativa?: boolean
          coordenador?: string | null
          created_at?: string
          empresa_id?: string | null
          estado?: string
          id?: string
          nome: string
        }
        Update: {
          ativa?: boolean
          coordenador?: string | null
          created_at?: string
          empresa_id?: string | null
          estado?: string
          id?: string
          nome?: string
        }
        Relationships: [
          {
            foreignKeyName: "regionais_empresa_id_fkey"
            columns: ["empresa_id"]
            isOneToOne: false
            referencedRelation: "empresas"
            referencedColumns: ["id"]
          },
        ]
      }
      user_roles: {
        Row: {
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
      vagas: {
        Row: {
          ampliacao: boolean
          cargo_id: string
          created_at: string
          criado_por: string | null
          data_abertura: string
          gestor_solicitante: string
          id: string
          loja_id: string | null
          motivo: string
          numero: string
          posicao_id: string | null
          prazo_fechamento: string | null
          previsao_admissao: string | null
          quantidade: number
          regional_id: string
          responsavel_recrutamento: string | null
          status: string
          tipo: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          ampliacao?: boolean
          cargo_id: string
          created_at?: string
          criado_por?: string | null
          data_abertura?: string
          gestor_solicitante: string
          id?: string
          loja_id?: string | null
          motivo: string
          numero?: string
          posicao_id?: string | null
          prazo_fechamento?: string | null
          previsao_admissao?: string | null
          quantidade?: number
          regional_id: string
          responsavel_recrutamento?: string | null
          status?: string
          tipo: string
          updated_at?: string
        }
        Update: {
          ampliacao?: boolean
          cargo_id?: string
          created_at?: string
          criado_por?: string | null
          data_abertura?: string
          gestor_solicitante?: string
          id?: string
          loja_id?: string | null
          motivo?: string
          numero?: string
          posicao_id?: string | null
          prazo_fechamento?: string | null
          previsao_admissao?: string | null
          quantidade?: number
          regional_id?: string
          responsavel_recrutamento?: string | null
          status?: string
          tipo?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "vagas_cargo_id_fkey"
            columns: ["cargo_id"]
            isOneToOne: false
            referencedRelation: "cargos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "vagas_loja_id_fkey"
            columns: ["loja_id"]
            isOneToOne: false
            referencedRelation: "lojas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "vagas_posicao_id_fkey"
            columns: ["posicao_id"]
            isOneToOne: false
            referencedRelation: "posicoes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "vagas_regional_id_fkey"
            columns: ["regional_id"]
            isOneToOne: false
            referencedRelation: "regionais"
            referencedColumns: ["id"]
          },
        ]
      }
      vinculos: {
        Row: {
          colaborador_id: string
          created_at: string
          fim: string | null
          id: string
          inicio: string
          tipo_contrato: string | null
        }
        ComputedFields: never
        Insert: {
          colaborador_id: string
          created_at?: string
          fim?: string | null
          id?: string
          inicio: string
          tipo_contrato?: string | null
        }
        Update: {
          colaborador_id?: string
          created_at?: string
          fim?: string | null
          id?: string
          inicio?: string
          tipo_contrato?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "vinculos_colaborador_id_fkey"
            columns: ["colaborador_id"]
            isOneToOne: false
            referencedRelation: "colaboradores"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      aprovar_orcamento: { Args: { _versao: string }; Returns: undefined }
      carregar_demo: { Args: Record<PropertyKey, never>; Returns: undefined }
      decidir_movimentacao: {
        Args: { _acao: string; _id: string; _justificativa?: string }
        Returns: string
      }
      definir_admitido: {
        Args: { _id: string; _nome: string }
        Returns: undefined
      }
      devolver_orcamento: { Args: { _versao: string }; Returns: undefined }
      duplicar_orcamento: {
        Args: {
          _ano: number
          _fim: string
          _inicio: string
          _nome: string
          _versao: string
        }
        Returns: string
      }
      efetivar_movimentacao_interna: {
        Args: { _id: string }
        Returns: undefined
      }
      gerar_alertas: { Args: Record<PropertyKey, never>; Returns: number }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      hc_ativo: {
        Args: { _cargo: string; _loja: string; _reg: string }
        Returns: number
      }
      hc_orcado: {
        Args: { _cargo: string; _loja: string; _reg: string }
        Returns: number
      }
      is_gestao: { Args: Record<PropertyKey, never>; Returns: boolean }
      minha_regional: { Args: Record<PropertyKey, never>; Returns: string }
      minhas_lojas: { Args: Record<PropertyKey, never>; Returns: string[] }
      posicao_livre: {
        Args: { _cargo: string; _loja: string; _reg: string }
        Returns: string
      }
      registrar_hc_diario: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      remover_demo: { Args: Record<PropertyKey, never>; Returns: undefined }
      tem_acesso: { Args: Record<PropertyKey, never>; Returns: boolean }
      tem_papel: {
        Args: { _roles: Database["public"]["Enums"]["app_role"][] }
        Returns: boolean
      }
      validar_orcamento: { Args: { _versao: string }; Returns: undefined }
      versao_referencia: { Args: Record<PropertyKey, never>; Returns: string }
      versao_vigente: { Args: Record<PropertyKey, never>; Returns: string }
      vincular_posicoes: { Args: Record<PropertyKey, never>; Returns: number }
    }
    Enums: {
      app_role:
        | "admin"
        | "diretoria"
        | "rh"
        | "recrutamento"
        | "dp"
        | "coordenador"
        | "gerente"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      app_role: [
        "admin",
        "diretoria",
        "rh",
        "recrutamento",
        "dp",
        "coordenador",
        "gerente",
      ],
    },
  },
} as const
