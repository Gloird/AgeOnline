import React from 'react'
import { useTranslation } from 'react-i18next'
import { Title, Text, Table, Code, Paper, Stack, Alert } from '@mantine/core'

export function GameConfigView() {
  const { t } = useTranslation()

  const sections = [
    {
      titleKey: 'config.production.title',
      params: [
        { key: 'config.production.base_rate', value: '10 / min' },
        { key: 'config.production.tick_interval', value: '60s' },
        { key: 'config.production.popularity_bonus', value: '+5%' },
      ],
    },
    {
      titleKey: 'config.recruitment.title',
      params: [
        { key: 'config.recruitment.base_time', value: '120s' },
        { key: 'config.recruitment.cost_multiplier', value: '1.0' },
      ],
    },
    {
      titleKey: 'config.promotion.title',
      params: [
        { key: 'config.promotion.min_population', value: '500' },
      ],
    },
  ]

  return (
    <div>
      <Title order={2} mb="xs">{t('config.title')}</Title>
      <Alert variant="light" color="blue" mb="lg">{t('config.read_only_note')}</Alert>
      <Stack gap="lg">
        {sections.map((section) => (
          <Paper key={section.titleKey} shadow="sm" p="md" withBorder>
            <Title order={4} mb="sm">{t(section.titleKey)}</Title>
            <Table>
              <Table.Thead>
                <Table.Tr>
                  <Table.Th>{t('config.parameter')}</Table.Th>
                  <Table.Th>{t('config.value')}</Table.Th>
                </Table.Tr>
              </Table.Thead>
              <Table.Tbody>
                {section.params.map((p) => (
                  <Table.Tr key={p.key}>
                    <Table.Td>{t(p.key)}</Table.Td>
                    <Table.Td><Code>{p.value}</Code></Table.Td>
                  </Table.Tr>
                ))}
              </Table.Tbody>
            </Table>
          </Paper>
        ))}
      </Stack>
    </div>
  )
}
