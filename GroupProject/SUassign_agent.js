// Author: bnoor-22
import { db } from './firebaseInit.js';
import { collection, getDocs, updateDoc, doc, query, where } from 'https://www.gstatic.com/firebasejs/9.22.1/firebase-firestore.js';

/**
 * Get all active agents and their current workload
 */
async function getAgentsWithWorkload() {
  try {
    // Get all agents with "approved" or "active" status
    const agentsQuery = query(
      collection(db, 'users'),
      where('role', '==', 'agent'),
      where('status', '==', 'approved')
    );
    
    const agentsSnapshot = await getDocs(agentsQuery);
    const agents = [];
    
    for (const agentDoc of agentsSnapshot.docs) {
      const agentData = agentDoc.data();
      
      // Count assigned claims for this agent
      const claimsQuery = query(
        collection(db, 'claims'),
        where('assignedTo', '==', agentDoc.id),
        where('status', 'in', ['assigned', 'in-progress', 'pending'])
      );
      
      const claimsSnapshot = await getDocs(claimsQuery);
      
      agents.push({
        id: agentDoc.id,
        name: agentData.name || agentData.email,
        email: agentData.email,
        workload: claimsSnapshot.size, // Number of active claims
        region: agentData.region || 'All'
      });
    }
    
    return agents;
  } catch (error) {
    console.error('Error fetching agents with workload:', error);
    return [];
  }
}

/**
 * Find the agent with the least workload
 */
function findLeastBusyAgent(agents, preferredRegion = null) {
  if (agents.length === 0) return null;
  
  // Filter by region if specified
  let eligibleAgents = preferredRegion
    ? agents.filter(agent => agent.region === preferredRegion || agent.region === 'All')
    : agents;
  
  // Fallback to all agents if no regional match
  if (eligibleAgents.length === 0) {
    eligibleAgents = agents;
  }
  
  // Sort by workload (ascending) and return the least busy agent
  eligibleAgents.sort((a, b) => a.workload - b.workload);
  
  return eligibleAgents[0];
}

/**
 * Assign a claim to an agent automatically (even distribution)
 */
export async function assignClaimAutomatically(claimId, preferredRegion = null) {
  try {
    // Get all agents with their current workload
    const agents = await getAgentsWithWorkload();
    
    if (agents.length === 0) {
      throw new Error('No available agents to assign claims');
    }
    
    // Find the least busy agent
    const selectedAgent = findLeastBusyAgent(agents, preferredRegion);
    
    if (!selectedAgent) {
      throw new Error('Could not find suitable agent');
    }
    
    // Update the claim with the assigned agent
    const claimRef = doc(db, 'claims', claimId);
    await updateDoc(claimRef, {
      assignedTo: selectedAgent.id,
      assignedToName: selectedAgent.name,
      assignedAt: new Date().toISOString(),
      status: 'assigned'
    });
    
    console.log(`Claim ${claimId} assigned to ${selectedAgent.name} (Workload: ${selectedAgent.workload})`);
    
    return {
      success: true,
      agent: selectedAgent,
      message: `Claim assigned to ${selectedAgent.name} (Current workload: ${selectedAgent.workload} claims)`
    };
    
  } catch (error) {
    console.error('Error assigning claim:', error);
    return {
      success: false,
      error: error.message
    };
  }
}

/**
 * Get workload statistics for all agents
 */
export async function getWorkloadStatistics() {
  try {
    const agents = await getAgentsWithWorkload();
    
    const totalClaims = agents.reduce((sum, agent) => sum + agent.workload, 0);
    const avgWorkload = agents.length > 0 ? totalClaims / agents.length : 0;
    
    return {
      agents: agents,
      totalAgents: agents.length,
      totalAssignedClaims: totalClaims,
      averageWorkload: avgWorkload.toFixed(1),
      mostBusy: agents.length > 0 ? agents.reduce((max, agent) => agent.workload > max.workload ? agent : max, agents[0]) : null,
      leastBusy: agents.length > 0 ? agents.reduce((min, agent) => agent.workload < min.workload ? agent : min, agents[0]) : null
    };
  } catch (error) {
    console.error('Error getting statistics:', error);
    return null;
  }
}
