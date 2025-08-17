#!/usr/bin/env node

/**
 * Database seeding script
 * Run with: npm run seed
 */

import { DatabaseSeedService } from '../services/databaseSeedService';

async function main() {
  try {
    console.log('🚀 Starting database seeding process...\n');

    // Test database connectivity first
    await DatabaseSeedService.testDatabase();
    console.log('');

    // Seed the database
    await DatabaseSeedService.seedDatabase();
    console.log('');

    // Show final statistics
    const stats = await DatabaseSeedService.getDatabaseStats();
    console.log('📊 Final Database Statistics:');
    console.log(`   Properties: ${stats.properties}`);
    console.log(`   Reviews: ${stats.reviews}`);
    console.log(`   Categories: ${stats.categories}`);
    console.log(`   Selections: ${stats.selections}`);
    console.log(`   Selected for Display: ${stats.selectedForDisplay}`);
    console.log('');

    console.log('🎉 Database seeding completed successfully!');
    process.exit(0);

  } catch (error) {
    console.error('💥 Seeding failed:', error);
    process.exit(1);
  }
}

// Run the script
main();
